"use client";

import { useState } from "react";
import { categoryBadge } from "./SupplierListTab";
import { formatBaht, formatDate } from "./format";
import { unwrap } from "@/components/admin/shared/alerts";
import { toggleSupplyItem } from "./supplierApi";
import { BTN_PRIMARY, BTN_SM, Badge, EmptyState, INPUT, TD, TH } from "@/components/admin/shared/ui";
import { CATEGORIES, type PurchaseOrder, type SupplyItem } from "./types";
import { useStackTable } from "@/components/admin/shared/useStackTable";

/** ราคาและวันที่ซื้อล่าสุดของแต่ละรายการ (pos เรียงใหม่สุดก่อน · ไม่นับ PO ที่ปฏิเสธ) */
function lastPurchases(pos: PurchaseOrder[]) {
  const last = new Map<number, { price: number; date: string; supplier: string }>();
  for (const po of pos) {
    if (po.status === "rejected") continue;
    for (const line of po.lines) {
      if (!last.has(line.supplyItemId)) last.set(line.supplyItemId, { price: line.unitPrice, date: po.createdAt, supplier: po.supplierName });
    }
  }
  return last;
}

/** รายการวัตถุดิบ/ของที่ร้านซื้อ — PO เลือกจากที่นี่ ชื่อจึงตรงกันและรวมยอดในรายงานได้ */
export default function SupplyItemsTab({ items, pos, onAdd, onEdit, onChanged }: {
  items: SupplyItem[];
  pos: PurchaseOrder[];
  onAdd: () => void;
  onEdit: (item: SupplyItem) => void;
  onChanged: (item: SupplyItem) => void;
}) {
  const stackRef = useStackTable();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const q = search.trim().toLowerCase();
  const rows = items.filter((i) => (!q || i.name.toLowerCase().includes(q)) && (!category || i.category === category));
  const last = lastPurchases(pos);

  const toggle = async (item: SupplyItem) => {
    setBusyId(item.id);
    const updated = await unwrap(toggleSupplyItem(item.id));
    setBusyId(null);
    if (updated) onChanged(updated);
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-2 md:gap-3 mb-4">
        <input type="search" aria-label="ค้นหารายการ" className={`${INPUT} py-2 sm:flex-1`} placeholder="🔍 ค้นหารายการ"
          value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select aria-label="กรองประเภท" className={`${INPUT} py-2 sm:w-auto`} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">ทุกประเภท</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <button onClick={onAdd} className={`${BTN_PRIMARY} py-2 whitespace-nowrap`}>+ เพิ่มรายการ</button>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon="🧺" text={items.length ? "ไม่พบรายการ" : "ยังไม่มีรายการ — เพิ่มรายการที่ร้านซื้อประจำก่อนสร้าง PO"} />
      ) : (
        <div ref={stackRef} className="overflow-x-auto">
          <table className="stack-table w-full min-w-[640px]">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500">
                <th className={`${TH} rounded-l-lg`}>รายการ</th>
                <th className={TH}>ประเภท</th>
                <th className={TH}>ซื้อล่าสุด</th>
                <th className={TH}>สถานะ</th>
                <th className={`${TH} rounded-r-lg`} />
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => {
                const bought = last.get(item.id);
                return (
                  <tr key={item.id} className={`border-t border-gray-50 hover:bg-gray-50 ${item.active ? "" : "opacity-60"}`}>
                    <td className={TD}>
                      <p className="text-sm font-medium text-amber-800">{item.name}</p>
                      <p className="text-xs text-gray-400">หน่วย: {item.unit}</p>
                    </td>
                    <td className={TD}><Badge className={categoryBadge(item.category)}>{item.category}</Badge></td>
                    <td className={`${TD} text-xs`}>
                      {bought ? (
                        <>
                          <p className="text-gray-700">{formatBaht(bought.price)} / {item.unit}</p>
                          <p className="text-gray-400">{formatDate(bought.date)} · {bought.supplier}</p>
                        </>
                      ) : (
                        <p className="text-gray-400">ยังไม่เคยซื้อ</p>
                      )}
                    </td>
                    <td className={TD}>
                      <Badge className={item.active ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-600"}>
                        {item.active ? "ใช้งาน" : "ปิดใช้"}
                      </Badge>
                    </td>
                    <td className={TD}>
                      <div className="flex gap-1.5 justify-end">
                        <button onClick={() => onEdit(item)} className={`${BTN_SM} border border-amber-300 text-amber-800 hover:bg-amber-50`}>
                          แก้ไข
                        </button>
                        <button disabled={busyId === item.id} onClick={() => toggle(item)}
                          className={`${BTN_SM} border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50`}>
                          {item.active ? "ปิดใช้" : "เปิดใช้"}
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
