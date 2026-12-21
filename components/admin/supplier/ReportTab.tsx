"use client";

import { useEffect, useState } from "react";
import { formatBaht, formatDate, formatMonth, formatQty, RANGE_PRESETS } from "./format";
import { showError } from "@/components/admin/shared/alerts";
import { downloadPurchaseCsv, fetchReport } from "./supplierApi";
import { BarRow, BTN_PRIMARY, EmptyState, INPUT, StatCard, TD, TH } from "@/components/admin/shared/ui";
import type { DateRange, PurchaseReport } from "./types";
import { useStackTable } from "@/components/admin/shared/useStackTable";

type Loaded = { key: string } & ({ ok: true; report: PurchaseReport } | { ok: false; message: string });

const keyOf = (r: DateRange) => `${r.from}|${r.to}`;

/** ราคาล่าสุดเทียบราคาเฉลี่ยของช่วง — ขึ้น/ลงเกิน 1% ถึงแสดงลูกศร */
function priceTrend(last: number, avg: number) {
  if (avg <= 0) return null;
  const change = (last - avg) / avg;
  if (Math.abs(change) < 0.01) return null;
  return change > 0
    ? { text: `▲ ${(change * 100).toFixed(0)}%`, className: "text-red-600" }
    : { text: `▼ ${(-change * 100).toFixed(0)}%`, className: "text-emerald-600" };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-gray-50 rounded-xl p-4">
      <h3 className="text-sm font-medium text-gray-700 mb-3">{title}</h3>
      {children}
    </section>
  );
}

/**
 * รายงานการซื้อตามช่วงวันที่สั่ง (นับเฉพาะ PO ที่รับของแล้ว) + export CSV ไปวิเคราะห์ต่อ
 * ตอบ: ซื้ออะไร เท่าไหร่ ราคาขึ้นไหม ซื้อกับใครมากสุด แต่ละเดือนใช้เงินเท่าไหร่
 */
export default function ReportTab() {
  const stackRef = useStackTable();
  const [range, setRange] = useState<DateRange>(() => RANGE_PRESETS[2].range());
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [exporting, setExporting] = useState(false);
  const key = keyOf(range);
  const validRange = range.from !== "" && range.to !== "" && range.from <= range.to;

  useEffect(() => {
    if (!validRange) return;
    let cancelled = false;
    fetchReport(range).then((r) => {
      if (!cancelled) setLoaded(r.ok ? { key, ok: true, report: r.data } : { key, ok: false, message: r.message });
    });
    return () => {
      cancelled = true;
    };
  }, [key, range, validRange]);

  const exportCsv = async () => {
    setExporting(true);
    const r = await downloadPurchaseCsv(range);
    setExporting(false);
    if (!r.ok) await showError(r.message);
  };

  const current = loaded?.key === key ? loaded : null;
  const report = current?.ok ? current.report : null;
  const maxMonth = Math.max(...(report?.byMonth.map((m) => m.total) ?? []), 1);
  const maxSupplier = Math.max(...(report?.bySupplier.map((s) => s.total) ?? []), 1);

  return (
    <div className="space-y-4">
      {/* ช่วงวันที่ + export */}
      <div className="flex flex-col lg:flex-row lg:items-end gap-3">
        <div className="flex flex-wrap gap-1.5">
          {RANGE_PRESETS.map((p) => {
            const r = p.range();
            const active = keyOf(r) === key;
            return (
              <button key={p.label} onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${active ? "bg-amber-500 border-amber-500 text-white" : "border-amber-200 text-amber-800 hover:bg-amber-50"}`}>
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2 lg:ml-auto">
          <label className="text-xs text-gray-500">
            ตั้งแต่
            <input type="date" className={`${INPUT} py-2 mt-0.5`} value={range.from} max={range.to}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
          </label>
          <label className="text-xs text-gray-500">
            ถึง
            <input type="date" className={`${INPUT} py-2 mt-0.5`} value={range.to} min={range.from}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
          </label>
        </div>
        <button onClick={exportCsv} disabled={exporting || !validRange} className={`${BTN_PRIMARY} whitespace-nowrap`}>
          <i className="fa-solid fa-file-csv mr-2" />
          {exporting ? "กำลังสร้างไฟล์…" : "Export CSV"}
        </button>
      </div>
      <p className="text-xs text-gray-500 -mt-1">
        ช่วงวันที่สั่ง · ยอดในรายงานนับเฉพาะ PO ที่ได้รับของแล้ว · ไฟล์ CSV มีทุก PO ในช่วงนี้ หนึ่งแถวต่อหนึ่งรายการ (เปิดด้วย Excel / Google Sheets)
      </p>

      {!validRange ? (
        <EmptyState icon="📅" text="เลือกวันที่เริ่มให้ไม่หลังวันที่สิ้นสุด" />
      ) : current && !current.ok ? (
        <EmptyState icon="⚠️" text={current.message} />
      ) : !report ? (
        <div role="status" aria-busy="true" className="space-y-4">
          <span className="sr-only">กำลังโหลดรายงาน…</span>
          <div className="grid grid-cols-3 gap-2 md:gap-4">
            {[0, 1, 2].map((i) => <div key={i} className="h-20 md:h-24 rounded-xl bg-amber-100/70 motion-safe:animate-pulse" />)}
          </div>
          <div className="h-48 rounded-xl bg-amber-100/70 motion-safe:animate-pulse" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 md:gap-4">
            <StatCard tone="emerald" label="ยอดซื้อ (รับของแล้ว)" value={formatBaht(report.receivedTotal)} />
            <StatCard tone="blue" label="PO ที่รับของ" value={report.receivedPoCount} sub="ใบ" />
            <StatCard label="สั่งแล้วรอรับของ" value={formatBaht(report.onOrderTotal)} />
          </div>

          {report.byItem.length === 0 ? (
            <EmptyState icon="📊" text="ช่วงนี้ยังไม่มี PO ที่รับของแล้ว" />
          ) : (
            <>
              <Section title="ซื้ออะไรบ้าง (เรียงตามยอดเงิน)">
                <div ref={stackRef} className="overflow-x-auto -mx-4 px-4">
                  <table className="stack-table w-full min-w-[720px] text-sm">
                    <thead>
                      <tr className="text-xs text-gray-500">
                        <th className={`${TH} pl-0`}>รายการ</th>
                        <th className={`${TH} text-right`}>จำนวนรวม</th>
                        <th className={`${TH} text-right`}>ยอดรวม</th>
                        <th className={`${TH} text-right`}>ราคาเฉลี่ย</th>
                        <th className={`${TH} text-right`}>ราคาล่าสุด</th>
                        <th className={TH}>ซื้อล่าสุดจาก</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.byItem.map((i) => {
                        const trend = priceTrend(i.lastPrice, i.avgPrice);
                        return (
                          <tr key={i.supplyItemId} className="border-t border-gray-200/70">
                            <td className={`${TD} pl-0`}>
                              <p className="font-medium text-amber-900">{i.name}</p>
                              {i.category && <p className="text-xs text-gray-400">{i.category}</p>}
                            </td>
                            <td className={`${TD} text-right tabular-nums whitespace-nowrap`}>{formatQty(i.qty)} {i.unit}</td>
                            <td className={`${TD} text-right tabular-nums font-semibold text-amber-800 whitespace-nowrap`}>{formatBaht(i.total)}</td>
                            <td className={`${TD} text-right tabular-nums whitespace-nowrap`}>{formatBaht(i.avgPrice)}</td>
                            <td className={`${TD} text-right tabular-nums whitespace-nowrap`}>
                              {formatBaht(i.lastPrice)}
                              {trend && <span className={`block text-xs ${trend.className}`}>{trend.text} จากเฉลี่ย</span>}
                            </td>
                            <td className={`${TD} text-xs text-gray-600`}>
                              {i.lastSupplier}
                              <span className="block text-gray-400">{formatDate(i.lastOrderedOn)}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Section>

              <div className="grid lg:grid-cols-2 gap-4">
                <Section title="ยอดซื้อรายเดือน">
                  <div className="space-y-2">
                    {report.byMonth.map((m) => (
                      <BarRow key={m.month} label={formatMonth(m.month)} value={m.total} ratio={m.total / maxMonth} display={formatBaht(m.total)} />
                    ))}
                  </div>
                </Section>
                <Section title="ยอดซื้อต่อ Supplier">
                  <div className="space-y-2">
                    {report.bySupplier.map((s) => (
                      <BarRow key={s.supplierId} label={s.supplierName} value={s.total} ratio={s.total / maxSupplier}
                        display={`${formatBaht(s.total)} · ${s.poCount} ใบ`} />
                    ))}
                  </div>
                </Section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
