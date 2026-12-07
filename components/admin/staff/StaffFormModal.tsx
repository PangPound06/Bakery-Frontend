"use client";

import { useState } from "react";
import AdminModal from "@/components/admin/shared/AdminModal";
import { confirmAction, showSaved, unwrap } from "@/components/admin/shared/alerts";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, LABEL } from "@/components/admin/shared/ui";
import { canAssign, canChangePassword } from "./permissions";
import { DEPARTMENTS, isOwnerRole, OWNER, ROLES } from "./roles";
import { createStaff, updateStaff, type StaffPayload } from "./staffApi";
import { COMPANY_DOMAIN, MIN_PASSWORD, type Branch, type Staff, type StaffForm, type Viewer } from "./types";

const emptyForm = (branchId: number | null): StaffForm => ({
  fullname: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "waiter",
  branchId,
});

const toForm = (s: Staff): StaffForm => ({
  fullname: s.fullname,
  email: s.email,
  password: "",
  confirmPassword: "",
  role: s.role,
  branchId: s.branchId,
});

/** ตรวจก่อนส่ง — คืนข้อความ error หรือ null */
function validate(form: StaffForm, adding: boolean, passwordEditable: boolean): string | null {
  if (!form.fullname.trim()) return "กรุณากรอกชื่อ-นามสกุล";
  if (adding && !form.email.trim().toLowerCase().endsWith(COMPANY_DOMAIN)) return `อีเมลต้องลงท้ายด้วย ${COMPANY_DOMAIN}`;
  if (adding && !form.password) return "กรุณากรอกรหัสผ่าน";
  if (passwordEditable && form.password) {
    if (form.password.length < MIN_PASSWORD) return `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD} ตัวอักษร`;
    if (form.password !== form.confirmPassword) return "รหัสผ่านไม่ตรงกัน";
  }
  return null;
}

/**
 * เพิ่มพนักงาน (Owner) / แก้ไขบัญชี — ช่องที่ไม่มีสิทธิ์แก้ถูกปิดไว้ (backend ตรวจซ้ำ)
 * ตำแหน่ง Owner ไม่มีให้เลือก (มีได้คนเดียว) — แสดงเฉพาะตอนแก้บัญชี Owner เอง
 */
export default function StaffFormModal({ staff, viewer, branches, defaultBranchId, onClose, onSaved }: {
  staff?: Staff;
  viewer: Viewer | null;
  branches: Branch[];
  /** สาขาที่กำลังดูอยู่ — ใช้เป็นค่าเริ่มต้นตอนเพิ่มพนักงาน */
  defaultBranchId: number | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const adding = !staff;
  const [form, setForm] = useState<StaffForm>(staff ? toForm(staff) : emptyForm(defaultBranchId));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const assignable = canAssign(viewer);
  const passwordEditable = adding || (staff !== undefined && canChangePassword(viewer, staff));
  const editingOwner = staff !== undefined && isOwnerRole(staff.role);
  const set = <K extends keyof StaffForm>(key: K, value: StaffForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate(form, adding, passwordEditable);
    if (problem) {
      setError(problem);
      return;
    }
    if (editingOwner && !isOwnerRole(form.role)) {
      const ok = await confirmAction(
        "สละตำแหน่ง Owner?",
        "คุณจะไม่ใช่ Owner อีกต่อไป และไม่มีใครจัดการพนักงานคนอื่นได้<br/><small>ตั้ง Owner กลับผ่านหน้านี้ไม่ได้</small>",
        "สละตำแหน่ง",
        true,
      );
      if (!ok) return;
    }

    const payload: StaffPayload = { fullname: form.fullname.trim(), role: form.role, branchId: form.branchId };
    if (adding) payload.email = form.email.trim();
    if (passwordEditable && form.password) payload.password = form.password;

    setSaving(true);
    setError("");
    const saved = await unwrap(staff ? updateStaff(staff.id, payload) : createStaff(payload));
    setSaving(false);
    if (!saved) return;
    onSaved();
    onClose();
    await showSaved(adding ? "เพิ่มพนักงานสำเร็จ" : "บันทึกข้อมูลสำเร็จ");
  };

  return (
    <AdminModal
      title={adding ? "➕ เพิ่มพนักงาน" : `✏️ แก้ไข ${staff.fullname || staff.email}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={`flex-1 ${BTN_SECONDARY}`}>ยกเลิก</button>
          <button type="submit" form="staff-form" disabled={saving} className={`flex-1 ${BTN_PRIMARY}`}>
            {saving ? "กำลังบันทึก…" : adding ? "เพิ่มพนักงาน" : "บันทึก"}
          </button>
        </>
      }
    >
      <form id="staff-form" onSubmit={submit} className="space-y-4">
        {error && <p className="bg-red-50 border border-red-200 text-red-600 px-4 py-2 rounded-lg text-sm">⚠️ {error}</p>}

        <label className="block">
          <span className={LABEL}>ชื่อ-นามสกุล *</span>
          <input className={INPUT} value={form.fullname} placeholder="ชื่อ นามสกุล" onChange={(e) => set("fullname", e.target.value)} />
        </label>

        <label className="block">
          <span className={LABEL}>อีเมล *</span>
          <input type="email" className={`${INPUT} disabled:bg-gray-100 disabled:text-gray-500`} value={form.email}
            placeholder={`example${COMPANY_DOMAIN}`} disabled={!adding} onChange={(e) => set("email", e.target.value)} />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className={LABEL}>ตำแหน่ง *</span>
            <select className={`${INPUT} disabled:bg-gray-100 disabled:text-gray-500`} value={form.role}
              disabled={!assignable} onChange={(e) => set("role", e.target.value)}>
              {DEPARTMENTS.map((d) => (
                <optgroup key={d.key} label={d.label}>
                  {ROLES.filter((r) => r.department === d.key && (r.value !== OWNER || editingOwner)).map((r) => (
                    <option key={r.value} value={r.value}>{r.icon} {r.title}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>สาขาที่ประจำ</span>
            <select className={`${INPUT} disabled:bg-gray-100 disabled:text-gray-500`} value={form.branchId ?? ""}
              disabled={!assignable} onChange={(e) => set("branchId", e.target.value ? Number(e.target.value) : null)}>
              <option value="">ยังไม่ระบุสาขา</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}{b.active ? "" : " (ปิดอยู่)"}</option>
              ))}
            </select>
          </label>
        </div>
        {!assignable && <p className="text-xs text-gray-500 -mt-2">ตำแหน่งและสาขาเปลี่ยนได้เฉพาะ Owner</p>}
        {assignable && !editingOwner && <p className="text-xs text-gray-500 -mt-2">Owner มีได้คนเดียว จึงไม่มีให้เลือกในรายการ</p>}

        {passwordEditable ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className={LABEL}>รหัสผ่าน {adding ? "*" : "(เว้นว่างถ้าไม่เปลี่ยน)"}</span>
              <input type="password" autoComplete="new-password" className={INPUT} value={form.password}
                placeholder={`อย่างน้อย ${MIN_PASSWORD} ตัวอักษร`} onChange={(e) => set("password", e.target.value)} />
            </label>
            <label className="block">
              <span className={LABEL}>ยืนยันรหัสผ่าน</span>
              <input type="password" autoComplete="new-password" className={INPUT} value={form.confirmPassword}
                placeholder="กรอกอีกครั้ง" onChange={(e) => set("confirmPassword", e.target.value)} />
            </label>
          </div>
        ) : (
          <p className="text-xs text-gray-500">รหัสผ่านเปลี่ยนได้เฉพาะเจ้าของบัญชี</p>
        )}
      </form>
    </AdminModal>
  );
}
