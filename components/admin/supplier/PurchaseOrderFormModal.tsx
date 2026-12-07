"use client";

import { useState } from "react";
import AdminModal from "@/components/admin/shared/AdminModal";
import SupplyItemFormModal from "./SupplyItemFormModal";
import { formatBaht, lastPriceOf } from "./format";
import { showError, showSaved, unwrap } from "@/components/admin/shared/alerts";
import { createPurchaseOrder, updatePurchaseOrderLines, type PoLinesPayload } from "./supplierApi";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, LABEL } from "@/components/admin/shared/ui";
import { CATEGORIES, type LineDraft, type PurchaseOrder, type Supplier, type SupplyItem } from "./types";

const NEW_ITEM = "new";

const newLine = (): LineDraft => ({ key: crypto.randomUUID(), supplyItemId: null, qty: "1", unitPrice: "" });

const toDrafts = (po: PurchaseOrder): LineDraft[] =>
  po.lines.map((l) => ({ key: String(l.id), supplyItemId: l.supplyItemId, qty: String(l.qty), unitPrice: String(l.unitPrice) }));

const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
const lineTotal = (l: LineDraft) => {
  const total = num(l.qty) * num(l.unitPrice);
  return Number.isFinite(total) ? total : 0;
};

/** ตรวจก่อนส่ง — คืนข้อความ error หรือ payload */
function toPayload(lines: LineDraft[], note: string): { error: string } | { payload: PoLinesPayload } {
  if (lines.length === 0) return { error: "เพิ่มอย่างน้อย 1 รายการ" };
  if (lines.some((l) => l.supplyItemId === null)) return { error: "เลือกรายการให้ครบทุกบรรทัด" };
  if (lines.some((l) => !(num(l.qty) > 0))) return { error: "จำนวนต้องมากกว่า 0" };
  if (lines.some((l) => !(num(l.unitPrice) >= 0))) return { error: "กรอกราคาต่อหน่วยให้ครบ (ไม่ติดลบ)" };
  return {
    payload: {
      note: note.trim(),
      lines: lines.map((l) => ({ supplyItemId: l.supplyItemId!, qty: num(l.qty), unitPrice: num(l.unitPrice) })),
    },
  };
}

/**
 * สร้าง PO (ไม่ส่ง po) / แก้รายการของ PO ที่ยังไม่จบ (ส่ง po)
 * เลือกรายการจากรายการวัตถุดิบ · เลือกแล้วเติมราคาล่าสุดที่เคยซื้อให้ · ยอดรวมจริงคิดที่ server
 */
export default function PurchaseOrderFormModal({ supplier, po, items, pos, onClose, onSaved, onItemCreated }: {
  supplier: Supplier;
  po?: PurchaseOrder;
  items: SupplyItem[];
  pos: PurchaseOrder[];
  onClose: () => void;
  onSaved: (po: PurchaseOrder) => void;
  onItemCreated: (item: SupplyItem) => void;
}) {
  const [lines, setLines] = useState<LineDraft[]>(po ? toDrafts(po) : [newLine()]);
  const [note, setNote] = useState(po?.note ?? "");
  const [saving, setSaving] = useState(false);
  /** บรรทัดที่กำลังเพิ่มรายการวัตถุดิบใหม่ */
  const [creatingFor, setCreatingFor] = useState<string | null>(null);

  const itemById = new Map(items.map((i) => [i.id, i]));
  const total = lines.reduce((s, l) => s + lineTotal(l), 0);

  const patch = (key: string, change: Partial<LineDraft>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...change } : l)));

  const pickItem = (line: LineDraft, itemId: number) => {
    const last = line.unitPrice === "" ? lastPriceOf(pos, itemId, supplier.id) : null;
    patch(line.key, { supplyItemId: itemId, ...(last !== null && { unitPrice: String(last) }) });
  };

  const save = async () => {
    const checked = toPayload(lines, note);
    if ("error" in checked) {
      await showError(checked.error);
      return;
    }
    setSaving(true);
    const saved = await unwrap(po ? updatePurchaseOrderLines(po.id, checked.payload) : createPurchaseOrder(supplier.id, checked.payload));
    setSaving(false);
    if (!saved) return;
    onSaved(saved);
    onClose();
    await showSaved(po ? `แก้ไข ${saved.poCode} แล้ว` : `สร้าง ${saved.poCode} แล้ว`);
  };

  return (
    <>
      <AdminModal
        wide
        title={po ? `แก้ไข ${po.poCode}` : `สร้าง PO — ${supplier.name}`}
        onClose={onClose}
        footer={
          <>
            <button onClick={onClose} className={`flex-1 ${BTN_SECONDARY}`}>ยกเลิก</button>
            <button onClick={save} disabled={saving} className={`flex-1 ${BTN_PRIMARY}`}>
              {saving ? "กำลังบันทึก…" : po ? "บันทึก" : "สร้าง PO"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="bg-amber-50 rounded-xl px-4 py-3 text-sm flex flex-wrap justify-between gap-x-4 gap-y-1">
            <p className="font-medium text-amber-900">{supplier.name}</p>
            <p className="text-amber-700 text-xs self-center">เงื่อนไขชำระ: {supplier.paymentTerms}</p>
          </div>

          <div>
            <p className={LABEL}>รายการ</p>
            {/* หัวคอลัมน์เฉพาะจอกว้าง — จอมือถือแต่ละบรรทัดเป็นการ์ด */}
            <div className="hidden sm:grid grid-cols-[1fr_5.5rem_7rem_6.5rem_2rem] gap-2 px-1 pb-1 text-xs text-gray-400">
              <span>รายการ</span><span>จำนวน</span><span>ราคา/หน่วย (฿)</span><span className="text-right">รวม</span><span />
            </div>
            <div className="space-y-2">
              {lines.map((line) => {
                const chosen = line.supplyItemId === null ? undefined : itemById.get(line.supplyItemId);
                const takenByOthers = new Set(lines.filter((l) => l.key !== line.key).map((l) => l.supplyItemId));
                const options = items.filter((i) => i.id === line.supplyItemId || (i.active && !takenByOthers.has(i.id)));
                return (
                  <div key={line.key}
                    className="grid grid-cols-[1fr_1fr_auto] sm:grid-cols-[1fr_5.5rem_7rem_6.5rem_2rem] gap-2 items-center rounded-xl border border-gray-100 sm:border-0 p-2 sm:p-0">
                    <select
                      aria-label="รายการ"
                      className={`${INPUT} col-span-2 sm:col-span-1`}
                      value={line.supplyItemId ?? ""}
                      onChange={(e) => (e.target.value === NEW_ITEM ? setCreatingFor(line.key) : pickItem(line, Number(e.target.value)))}
                    >
                      <option value="" disabled>เลือกรายการ…</option>
                      {CATEGORIES.map((cat) => {
                        const group = options.filter((i) => i.category === cat);
                        return group.length > 0 && (
                          <optgroup key={cat} label={cat}>
                            {group.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
                          </optgroup>
                        );
                      })}
                      <option value={NEW_ITEM}>+ เพิ่มรายการใหม่…</option>
                    </select>
                    <button
                      onClick={() => setLines((ls) => ls.filter((l) => l.key !== line.key))}
                      disabled={lines.length === 1}
                      aria-label="ลบบรรทัดนี้"
                      className="sm:order-last size-9 sm:size-8 grid place-items-center rounded-lg text-red-500 hover:bg-red-50 disabled:opacity-30"
                    >
                      ✕
                    </button>
                    <label className="relative">
                      <span className="sm:sr-only text-[11px] text-gray-400">จำนวน{chosen ? ` (${chosen.unit})` : ""}</span>
                      <input aria-label="จำนวน" className={INPUT} type="number" inputMode="decimal" min={0} step="any"
                        value={line.qty} onChange={(e) => patch(line.key, { qty: e.target.value })} />
                    </label>
                    <label>
                      <span className="sm:sr-only text-[11px] text-gray-400">ราคา/หน่วย (฿)</span>
                      <input aria-label="ราคาต่อหน่วย" className={INPUT} type="number" inputMode="decimal" min={0} step="0.01"
                        placeholder="0.00" value={line.unitPrice} onChange={(e) => patch(line.key, { unitPrice: e.target.value })} />
                    </label>
                    <p className="text-sm font-medium text-amber-800 text-right tabular-nums self-end sm:self-center pb-2.5 sm:pb-0">
                      {formatBaht(lineTotal(line))}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
              <button onClick={() => setLines((ls) => [...ls, newLine()])} className={`${BTN_SECONDARY} py-2`}>
                + เพิ่มบรรทัด
              </button>
              <p className="text-sm font-bold text-amber-800">ยอดรวม {formatBaht(total)}</p>
            </div>
          </div>

          <label className="block">
            <span className={LABEL}>หมายเหตุ</span>
            <textarea className={`${INPUT} resize-none`} rows={2} maxLength={500} placeholder="เช่น ส่งก่อน 9 โมง"
              value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>
      </AdminModal>

      {creatingFor && (
        <SupplyItemFormModal
          defaultCategory={supplier.category}
          onClose={() => setCreatingFor(null)}
          onSaved={(item) => {
            onItemCreated(item);
            patch(creatingFor, { supplyItemId: item.id });
          }}
        />
      )}
    </>
  );
}
