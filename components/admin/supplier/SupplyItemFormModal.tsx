"use client";

import { useState } from "react";
import AdminModal from "@/components/admin/shared/AdminModal";
import { showError, showSaved, unwrap } from "@/components/admin/shared/alerts";
import { createSupplyItem, updateSupplyItem } from "./supplierApi";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, LABEL } from "@/components/admin/shared/ui";
import { CATEGORIES, EMPTY_ITEM_FORM, UNITS, type SupplyItem, type SupplyItemForm } from "./types";

/** เพิ่ม/แก้ไขรายการวัตถุดิบ — หน่วยเลือกจากรายการหรือพิมพ์เองได้ */
export default function SupplyItemFormModal({ item, defaultCategory, onClose, onSaved }: {
  item?: SupplyItem;
  defaultCategory?: string;
  onClose: () => void;
  onSaved: (item: SupplyItem) => void;
}) {
  const [form, setForm] = useState<SupplyItemForm>(
    item ? { name: item.name, unit: item.unit, category: item.category } : { ...EMPTY_ITEM_FORM, category: defaultCategory ?? EMPTY_ITEM_FORM.category },
  );
  const [saving, setSaving] = useState(false);
  const set = (key: keyof SupplyItemForm, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    if (!form.name.trim() || !form.unit.trim()) {
      await showError("กรอกชื่อและหน่วยให้ครบ");
      return;
    }
    setSaving(true);
    const saved = await unwrap(item ? updateSupplyItem(item.id, form) : createSupplyItem(form));
    setSaving(false);
    if (!saved) return;
    onSaved(saved);
    onClose();
    await showSaved(item ? "แก้ไขรายการแล้ว" : "เพิ่มรายการแล้ว");
  };

  return (
    <AdminModal
      title={item ? `แก้ไข ${item.name}` : "เพิ่มรายการวัตถุดิบ"}
      onClose={onClose}
      footer={
        <>
          <button onClick={onClose} className={`flex-1 ${BTN_SECONDARY}`}>ยกเลิก</button>
          <button onClick={save} disabled={saving} className={`flex-1 ${BTN_PRIMARY}`}>
            {saving ? "กำลังบันทึก…" : "บันทึก"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <label className="block">
          <span className={LABEL}>ชื่อรายการ *</span>
          <input className={INPUT} maxLength={120} placeholder="เช่น แป้งสาลีอเนกประสงค์" value={form.name}
            onChange={(e) => set("name", e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className={LABEL}>หน่วย *</span>
            <input className={INPUT} maxLength={20} list="supply-units" value={form.unit}
              onChange={(e) => set("unit", e.target.value)} />
            <datalist id="supply-units">
              {UNITS.map((u) => <option key={u} value={u} />)}
            </datalist>
          </label>
          <label className="block">
            <span className={LABEL}>ประเภท</span>
            <select className={INPUT} value={form.category} onChange={(e) => set("category", e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        {item && (
          <p className="text-xs text-gray-500">แก้ชื่อ/หน่วยแล้ว PO เก่ายังแสดงชื่อเดิม ณ วันที่สั่ง</p>
        )}
      </div>
    </AdminModal>
  );
}
