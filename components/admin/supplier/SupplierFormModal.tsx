"use client";

import { useState } from "react";
import AdminModal from "@/components/admin/shared/AdminModal";
import { showError, showSaved, unwrap } from "@/components/admin/shared/alerts";
import { createSupplier, updateSupplier } from "./supplierApi";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, LABEL } from "@/components/admin/shared/ui";
import { CATEGORIES, EMPTY_SUPPLIER_FORM, PAYMENT_TERMS, type Supplier, type SupplierForm } from "./types";

type TextKey = "name" | "contactName" | "phone" | "email" | "taxId" | "address";

/** ช่องข้อความ — sanitize ตัดตัวอักษรที่ไม่ควรมีตั้งแต่ตอนพิมพ์ */
const TEXT_FIELDS: { key: TextKey; label: string; placeholder: string; numeric?: number; sanitize?: (v: string) => string }[] = [
  { key: "name", label: "ชื่อบริษัท *", placeholder: "บ.ชื่อบริษัท จำกัด" },
  { key: "contactName", label: "ชื่อผู้ติดต่อ *", placeholder: "คุณชื่อ นามสกุล", sanitize: (v) => v.replace(/[^a-zA-Zก-๙\s]/g, "") },
  { key: "phone", label: "โทรศัพท์ *", placeholder: "0XXXXXXXXX", numeric: 10 },
  { key: "email", label: "อีเมล", placeholder: "email@company.com" },
  { key: "taxId", label: "เลขผู้เสียภาษี", placeholder: "13 หลัก", numeric: 13 },
  { key: "address", label: "ที่อยู่", placeholder: "ที่อยู่บริษัท" },
];

const toForm = (s: Supplier): SupplierForm => ({
  name: s.name,
  contactName: s.contactName,
  phone: s.phone,
  email: s.email ?? "",
  taxId: s.taxId ?? "",
  address: s.address ?? "",
  category: s.category,
  paymentTerms: s.paymentTerms,
  note: s.note ?? "",
});

/** เพิ่ม Supplier (ไม่ส่ง supplier) / แก้ไข (ส่ง supplier) */
export default function SupplierFormModal({ supplier, onClose, onSaved }: {
  supplier?: Supplier;
  onClose: () => void;
  onSaved: (s: Supplier) => void;
}) {
  const [form, setForm] = useState<SupplierForm>(supplier ? toForm(supplier) : EMPTY_SUPPLIER_FORM);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof SupplierForm>(key: K, value: SupplierForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    if (!form.name.trim() || !form.contactName.trim() || !form.phone) {
      await showError("กรอกชื่อบริษัท ผู้ติดต่อ และเบอร์โทรให้ครบ");
      return;
    }
    setSaving(true);
    const saved = await unwrap(supplier ? updateSupplier(supplier.id, form) : createSupplier(form));
    setSaving(false);
    if (!saved) return;
    onSaved(saved);
    onClose();
    await showSaved(supplier ? "แก้ไขสำเร็จ" : "เพิ่ม Supplier สำเร็จ");
  };

  return (
    <AdminModal
      title={supplier ? `แก้ไข ${supplier.name}` : "เพิ่ม Supplier ใหม่"}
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
        {TEXT_FIELDS.map((f) => (
          <label key={f.key} className="block">
            <span className={LABEL}>{f.label}</span>
            <input
              className={INPUT}
              placeholder={f.placeholder}
              inputMode={f.numeric ? "numeric" : "text"}
              maxLength={f.numeric}
              value={form[f.key]}
              onChange={(e) => {
                const raw = e.target.value;
                const value = f.numeric ? raw.replace(/\D/g, "").slice(0, f.numeric) : f.sanitize ? f.sanitize(raw) : raw;
                set(f.key, value);
              }}
            />
          </label>
        ))}
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className={LABEL}>ประเภทสินค้า</span>
            <select className={INPUT} value={form.category} onChange={(e) => set("category", e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>เงื่อนไขชำระ</span>
            <select className={INPUT} value={form.paymentTerms} onChange={(e) => set("paymentTerms", e.target.value)}>
              {PAYMENT_TERMS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <label className="block">
          <span className={LABEL}>หมายเหตุ</span>
          <textarea
            className={`${INPUT} resize-none`}
            rows={2}
            placeholder="สินค้าที่จัดจำหน่าย..."
            value={form.note}
            onChange={(e) => set("note", e.target.value)}
          />
        </label>
      </div>
    </AdminModal>
  );
}
