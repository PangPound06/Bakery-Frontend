"use client";

import { useState } from "react";
import { formatDate } from "./format";
import { BTN_SM, Badge, EmptyState, INPUT, TD, TH } from "@/components/admin/shared/ui";
import { CATEGORIES, type PurchaseOrder, type Supplier } from "./types";
import { useStackTable } from "@/components/admin/shared/useStackTable";

const CATEGORY_BADGE: Record<string, string> = {
  "วัตถุดิบ": "bg-blue-50 text-blue-700",
  "บรรจุภัณฑ์": "bg-emerald-50 text-emerald-700",
  "อุปกรณ์": "bg-purple-50 text-purple-700",
};
const AVATAR = ["bg-amber-100 text-amber-800", "bg-blue-100 text-blue-800", "bg-emerald-100 text-emerald-800", "bg-purple-100 text-purple-800"];

export const categoryBadge = (category: string) => CATEGORY_BADGE[category] ?? "bg-gray-100 text-gray-700";
export const statusBadge = (s: Supplier) =>
  s.status === "active" ? { label: "ใช้งานอยู่", className: "bg-emerald-100 text-emerald-700" } : { label: "ระงับแล้ว", className: "bg-red-100 text-red-700" };
export const avatarClass = (id: number) => AVATAR[id % AVATAR.length];

/** รายชื่อ Supplier — ค้นหา/กรองในหน้า · คลิกแถวดูรายละเอียด */
export default function SupplierListTab({ suppliers, pos, selectedId, onSelect, onNewPo, onToggle }: {
  suppliers: Supplier[];
  pos: PurchaseOrder[];
  selectedId: number | null;
  onSelect: (s: Supplier) => void;
  onNewPo: (s: Supplier) => void;
  onToggle: (s: Supplier) => void;
}) {
  const stackRef = useStackTable();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const q = search.trim().toLowerCase();
  const rows = suppliers
    .filter((s) => !q || s.name.toLowerCase().includes(q) || s.contactName.toLowerCase().includes(q))
    .filter((s) => !category || s.category === category)
    .filter((s) => !status || s.status === status)
    .sort((a, b) => a.name.localeCompare(b.name, "th"));
  /** pos เรียงใหม่สุดก่อน → ตัวแรกที่เจอคือ PO ล่าสุด */
  const lastPo = (id: number) => pos.find((p) => p.supplierId === id);

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-2 md:gap-3 mb-4">
        <input
          type="search"
          aria-label="ค้นหา Supplier"
          className={`${INPUT} py-2 sm:flex-1`}
          placeholder="🔍 ค้นหาชื่อบริษัท / ผู้ติดต่อ"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select aria-label="กรองประเภท" className={`${INPUT} py-2 sm:w-auto`} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">ทุกประเภท</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select aria-label="กรองสถานะ" className={`${INPUT} py-2 sm:w-auto`} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">ทุกสถานะ</option>
            <option value="active">ใช้งานอยู่</option>
            <option value="suspended">ระงับแล้ว</option>
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon="🔍" text="ไม่พบ Supplier" />
      ) : (
        <div ref={stackRef} className="overflow-x-auto">
          <table className="stack-table w-full min-w-[640px]">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500">
                <th className={`${TH} rounded-l-lg`}>บริษัท</th>
                <th className={TH}>ประเภท</th>
                <th className={TH}>ติดต่อ</th>
                <th className={TH}>PO ล่าสุด</th>
                <th className={TH}>สถานะ</th>
                <th className={`${TH} text-center rounded-r-lg`}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const last = lastPo(s.id);
                const st = statusBadge(s);
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelect(s)}
                    className={`border-t border-gray-50 cursor-pointer transition-colors ${selectedId === s.id ? "bg-amber-50" : "hover:bg-gray-50"}`}
                  >
                    <td className={TD}>
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`size-9 rounded-full grid place-items-center text-xs font-medium shrink-0 ${avatarClass(s.id)}`}>
                          {s.name.slice(0, 2)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-amber-800 truncate max-w-[12rem]">{s.name}</p>
                          {s.note && <p className="text-xs text-gray-400 truncate max-w-[12rem]">{s.note}</p>}
                        </div>
                      </div>
                    </td>
                    <td className={TD}><Badge className={categoryBadge(s.category)}>{s.category}</Badge></td>
                    <td className={TD}>
                      <p className="text-xs text-amber-800">{s.contactName}</p>
                      <p className="text-xs text-gray-400">{s.phone}</p>
                    </td>
                    <td className={TD}>
                      {last ? (
                        <>
                          <p className="text-xs font-medium text-amber-800">{last.poCode}</p>
                          <p className="text-xs text-gray-400">{formatDate(last.createdAt)}</p>
                        </>
                      ) : (
                        <p className="text-xs text-gray-400">-</p>
                      )}
                    </td>
                    <td className={TD}><Badge className={st.className}>{st.label}</Badge></td>
                    <td className={TD}>
                      <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => onNewPo(s)}
                          disabled={s.status !== "active"}
                          title={s.status !== "active" ? "Supplier ถูกระงับ" : undefined}
                          className={`${BTN_SM} bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-40`}
                        >
                          + PO
                        </button>
                        <button
                          onClick={() => onToggle(s)}
                          className={`${BTN_SM} border ${s.status === "active" ? "border-gray-300 text-gray-600 hover:bg-gray-50" : "border-emerald-300 text-emerald-700 hover:bg-emerald-50"}`}
                        >
                          {s.status === "active" ? "ระงับ" : "เปิดใช้"}
                        </button>
                      </div>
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
