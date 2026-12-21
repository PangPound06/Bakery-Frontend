"use client";

import { useState } from "react";
import AdminModal from "@/components/admin/shared/AdminModal";
import { showError, showSaved, unwrap } from "@/components/admin/shared/alerts";
import { createSupplyItem, updateSupplyItem } from "./supplierApi";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, LABEL } from "@/components/admin/shared/ui";
import { CATEGORIES, EMPTY_ITEM_FORM, UNITS, type SupplyItem, type SupplyItemForm } from "./types";

/** เพิ่ม/แก้ไขรายการวัตถุดิบ — หน่วยกดเลือกจากปุ่ม หรือกด "อื่นๆ" แล้วพิมพ์เอง */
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
  // หน่วยที่ไม่อยู่ในรายการ (รายการเดิมที่พิมพ์เอง) เปิดช่อง "อื่นๆ" ไว้ตั้งแต่แรก
  const [customUnit, setCustomUnit] = useState(Boolean(form.unit) && !isPresetUnit(form.unit));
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
        <fieldset>
          <legend className={LABEL}>หน่วย *</legend>
          <div className="flex flex-wrap gap-2">
            {UNITS.map((u) => (
              <button key={u} type="button" aria-pressed={!customUnit && form.unit === u}
                onClick={() => { setCustomUnit(false); set("unit", u); }}
                className={`${UNIT_CHIP} ${!customUnit && form.unit === u ? UNIT_CHIP_ON : UNIT_CHIP_OFF}`}>
                {u}
              </button>
            ))}
            <button type="button" aria-pressed={customUnit}
              onClick={() => { setCustomUnit(true); if (isPresetUnit(form.unit)) set("unit", ""); }}
              className={`${UNIT_CHIP} ${customUnit ? UNIT_CHIP_ON : UNIT_CHIP_OFF}`}>
              อื่นๆ
            </button>
          </div>
          {customUnit && (
            <input className={`${INPUT} mt-2`} maxLength={20} autoFocus placeholder="พิมพ์หน่วย เช่น ขวด, กระป๋อง"
              aria-label="หน่วยอื่นๆ" value={form.unit} onChange={(e) => set("unit", e.target.value)} />
          )}
        </fieldset>
        <label className="block">
          <span className={LABEL}>ประเภท</span>
          <select className={INPUT} value={form.category} onChange={(e) => set("category", e.target.value)}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {item && (
          <p className="text-xs text-gray-500">แก้ชื่อ/หน่วยแล้ว PO เก่ายังแสดงชื่อเดิม ณ วันที่สั่ง</p>
        )}
      </div>
    </AdminModal>
  );
}

const isPresetUnit = (unit: string) => (UNITS as readonly string[]).includes(unit);

const UNIT_CHIP = "min-h-11 px-4 rounded-xl border text-sm font-medium transition-colors";
const UNIT_CHIP_ON = "border-amber-500 bg-amber-500 text-white";
const UNIT_CHIP_OFF = "border-gray-200 bg-white text-gray-700 hover:border-amber-300 hover:bg-amber-50";
