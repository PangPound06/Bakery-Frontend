"use client";

import { useState } from "react";
import { daysUntil, formatBaht, formatDate, isOutstanding, isOverdue, PAYMENT, sumTotal } from "./format";
import { togglePoPaid } from "./supplierActions";
import { Badge, EmptyState, StatCard, TD, TH } from "@/components/admin/shared/ui";
import type { PurchaseOrder } from "./types";
import { useStackTable } from "@/components/admin/shared/useStackTable";

/** "เลยกำหนด 3 วัน" / "ครบกำหนดวันนี้" / "อีก 12 วัน" */
function dueLabel(po: PurchaseOrder) {
  if (!po.dueDate || !isOutstanding(po)) return null;
  const d = daysUntil(po.dueDate);
  if (d < 0) return { text: `เลยกำหนด ${-d} วัน`, className: "text-red-600 font-medium" };
  if (d === 0) return { text: "ครบกำหนดวันนี้", className: "text-amber-700 font-medium" };
  return { text: `อีก ${d} วัน`, className: "text-gray-500" };
}

/** ค้างจ่ายก่อน (ใกล้ครบกำหนดก่อน) แล้วตามด้วยที่จ่ายแล้ว (จ่ายล่าสุดก่อน) */
function byUrgency(a: PurchaseOrder, b: PurchaseOrder) {
  if (isOutstanding(a) !== isOutstanding(b)) return isOutstanding(a) ? -1 : 1;
  if (isOutstanding(a)) return (a.dueDate ?? "").localeCompare(b.dueDate ?? "");
  return (b.paidAt ?? "").localeCompare(a.paidAt ?? "");
}

/** ใบแจ้งหนี้ = PO ที่รับของแล้ว · ครบกำหนด = วันที่รับ + เครดิตของ Supplier */
export default function InvoiceTab({ pos, onChanged }: { pos: PurchaseOrder[]; onChanged: (po: PurchaseOrder) => void }) {
  const stackRef = useStackTable();
  const [busyId, setBusyId] = useState<number | null>(null);
  const bills = pos.filter((p) => p.status === "delivered").sort(byUrgency);
  const outstanding = bills.filter(isOutstanding);
  const overdue = bills.filter(isOverdue);
  const paid = bills.filter((p) => p.paymentStatus === "paid");

  const toggle = async (po: PurchaseOrder) => {
    setBusyId(po.id);
    const updated = await togglePoPaid(po);
    setBusyId(null);
    if (updated) onChanged(updated);
  };

  return (
    <>
      <div className="grid grid-cols-3 gap-2 md:gap-4 mb-6">
        <StatCard label="ค้างชำระ" value={formatBaht(sumTotal(outstanding))} sub={`${outstanding.length} ใบ`} />
        <StatCard tone={overdue.length ? "red" : "emerald"} label="เลยกำหนด" value={formatBaht(sumTotal(overdue))} sub={`${overdue.length} ใบ`} />
        <StatCard tone="emerald" label="ชำระแล้ว" value={formatBaht(sumTotal(paid))} sub={`${paid.length} ใบ`} />
      </div>

      {bills.length === 0 ? (
        <EmptyState icon="📄" text="ยังไม่มีใบแจ้งหนี้ (เกิดเมื่อ PO ได้รับของแล้ว)" />
      ) : (
        <div ref={stackRef} className="overflow-x-auto">
          <table className="stack-table w-full min-w-[680px]">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500">
                <th className={`${TH} rounded-l-lg`}>รหัส PO</th>
                <th className={TH}>Supplier</th>
                <th className={`${TH} text-right`}>ยอดเงิน</th>
                <th className={TH}>รับของ</th>
                <th className={TH}>ครบกำหนด</th>
                <th className={`${TH} rounded-r-lg`}>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((po) => {
                const due = dueLabel(po);
                const payment = PAYMENT[po.paymentStatus];
                return (
                  <tr key={po.id} className={`border-t border-gray-50 ${isOverdue(po) ? "bg-red-50/60" : "hover:bg-gray-50"}`}>
                    <td className={`${TD} font-bold text-amber-700 text-sm whitespace-nowrap`}>{po.poCode}</td>
                    <td className={`${TD} text-sm text-amber-800 whitespace-nowrap`}>{po.supplierName}</td>
                    <td className={`${TD} text-right font-semibold text-amber-700 tabular-nums whitespace-nowrap`}>{formatBaht(po.total)}</td>
                    <td className={`${TD} text-xs text-gray-500 whitespace-nowrap`}>{formatDate(po.receivedAt)}</td>
                    <td className={`${TD} text-xs whitespace-nowrap`}>
                      <p className="text-gray-700">{formatDate(po.dueDate)}</p>
                      {due && <p className={due.className}>{due.text}</p>}
                      {po.paymentStatus === "paid" && <p className="text-gray-400">จ่ายเมื่อ {formatDate(po.paidAt)}</p>}
                    </td>
                    <td className={TD}>
                      <button disabled={busyId === po.id} onClick={() => toggle(po)} title="เปลี่ยนสถานะการชำระ"
                        className="disabled:opacity-50 hover:opacity-75">
                        <Badge className={payment.badge}>{payment.label} ▾</Badge>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
