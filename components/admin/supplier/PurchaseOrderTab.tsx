"use client";

import { useState } from "react";
import { formatBaht, formatDate, isFinal, lineSummary, PAYMENT, PO_STATUS } from "./format";
import { pickPoStatus, togglePoPaid } from "./supplierActions";
import { BTN_SM, Badge, EmptyState, INPUT, TD, TH } from "@/components/admin/shared/ui";
import type { PoStatus, PurchaseOrder } from "./types";
import { useStackTable } from "@/components/admin/shared/useStackTable";

type StatusFilter = "" | "open" | PoStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "", label: "ทุกสถานะ" },
  { value: "open", label: "ยังไม่รับของ" },
  { value: "delivered", label: "ได้รับแล้ว" },
  { value: "rejected", label: "ปฏิเสธ" },
];

const matches = (po: PurchaseOrder, f: StatusFilter) => (f === "" ? true : f === "open" ? !isFinal(po) : po.status === f);

/** ใบสั่งซื้อทั้งหมด (ใหม่สุดก่อน) — คลิกป้ายสถานะเพื่อเปลี่ยน · แก้รายการได้จนกว่าจะรับของ/ปฏิเสธ */
export default function PurchaseOrderTab({ pos, onEdit, onChanged }: {
  pos: PurchaseOrder[];
  onEdit: (po: PurchaseOrder) => void;
  onChanged: (po: PurchaseOrder) => void;
}) {
  const stackRef = useStackTable();
  const [filter, setFilter] = useState<StatusFilter>("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const rows = pos.filter((p) => matches(p, filter));

  const run = async (po: PurchaseOrder, action: (po: PurchaseOrder) => Promise<PurchaseOrder | null>) => {
    setBusyId(po.id);
    const updated = await action(po);
    setBusyId(null);
    if (updated) onChanged(updated);
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <select aria-label="กรองสถานะ PO" className={`${INPUT} py-2 sm:w-auto`} value={filter}
          onChange={(e) => setFilter(e.target.value as StatusFilter)}>
          {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon="🧾" text="ยังไม่มีใบสั่งซื้อ" />
      ) : (
        <div ref={stackRef} className="overflow-x-auto">
          <table className="stack-table w-full min-w-[760px]">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500">
                <th className={`${TH} rounded-l-lg`}>รหัส PO</th>
                <th className={TH}>Supplier</th>
                <th className={TH}>รายการ</th>
                <th className={`${TH} text-right`}>ยอดรวม</th>
                <th className={TH}>สถานะ PO</th>
                <th className={TH}>การชำระ</th>
                <th className={`${TH} rounded-r-lg`} />
              </tr>
            </thead>
            <tbody>
              {rows.map((po) => {
                const busy = busyId === po.id;
                const status = PO_STATUS[po.status];
                const payment = PAYMENT[po.paymentStatus];
                return (
                  <tr key={po.id} className="border-t border-gray-50 hover:bg-gray-50 align-top">
                    <td className={TD}>
                      <p className="font-bold text-amber-700 text-sm whitespace-nowrap">{po.poCode}</p>
                      <p className="text-xs text-gray-400">{formatDate(po.createdAt)}</p>
                    </td>
                    <td className={`${TD} text-sm text-amber-800 whitespace-nowrap`}>{po.supplierName}</td>
                    <td className={`${TD} text-xs text-gray-600 max-w-[16rem]`}>
                      <p className="line-clamp-2" title={po.lines.map((l) => l.itemName).join(", ")}>{lineSummary(po)}</p>
                    </td>
                    <td className={`${TD} text-right font-semibold text-amber-700 text-sm tabular-nums whitespace-nowrap`}>
                      {formatBaht(po.total)}
                    </td>
                    <td className={TD}>
                      {isFinal(po) ? (
                        <Badge className={status.badge}>{status.label}</Badge>
                      ) : (
                        <button disabled={busy} onClick={() => run(po, pickPoStatus)} title="เปลี่ยนสถานะ"
                          className="disabled:opacity-50 hover:opacity-75">
                          <Badge className={status.badge}>{status.label} ▾</Badge>
                        </button>
                      )}
                    </td>
                    <td className={TD}>
                      {po.paymentStatus === "cancelled" ? (
                        <Badge className={payment.badge}>{payment.label}</Badge>
                      ) : (
                        <button disabled={busy} onClick={() => run(po, togglePoPaid)} title="เปลี่ยนสถานะการชำระ"
                          className="disabled:opacity-50 hover:opacity-75">
                          <Badge className={payment.badge}>{payment.label} ▾</Badge>
                        </button>
                      )}
                    </td>
                    <td className={TD}>
                      {!isFinal(po) && (
                        <button onClick={() => onEdit(po)} className={`${BTN_SM} border border-amber-300 text-amber-800 hover:bg-amber-50`}>
                          แก้ไข
                        </button>
                      )}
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
