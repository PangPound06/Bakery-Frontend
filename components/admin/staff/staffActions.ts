import Swal from "sweetalert2";
import { confirmAction, esc, showSaved, unwrap } from "@/components/admin/shared/alerts";
import { deleteStaff, toggleStaffStatus } from "./staffApi";
import type { Staff } from "./types";

/** การกระทำที่ต้องถามยืนยันก่อน — คืนผล หรือ null/false ถ้ายกเลิก/ไม่สำเร็จ (แจ้ง error ให้แล้ว) */

const nameOf = (s: Staff) => esc(s.fullname || s.email);

export async function confirmToggleStatus(s: Staff): Promise<Staff | null> {
  const activating = s.status !== "active";
  const ok = await confirmAction(
    activating ? "เปิดใช้บัญชีนี้?" : "ปิดใช้บัญชีนี้?",
    activating ? nameOf(s) : `${nameOf(s)}<br/><small>เข้าสู่ระบบและจัดการอะไรไม่ได้จนกว่าจะเปิดใช้อีกครั้ง</small>`,
    activating ? "เปิดใช้" : "ปิดใช้",
    !activating,
  );
  return ok ? unwrap(toggleStaffStatus(s.id)) : null;
}

/** ลบบัญชีตัวเอง → ออกจากระบบทันที */
export async function confirmDeleteStaff(s: Staff, self: boolean): Promise<boolean> {
  const ok = await confirmAction(
    self ? "ลบบัญชีของคุณ?" : "ลบบัญชีพนักงาน?",
    self
      ? "บัญชีจะถูกลบถาวรและออกจากระบบทันที<br/><small>ย้อนกลับไม่ได้</small>"
      : `<b>${nameOf(s)}</b><br/><small>ลบถาวร ย้อนกลับไม่ได้ — ถ้าแค่พักงาน แนะนำ "ปิดใช้" แทน</small>`,
    self ? "ลบบัญชีและออกจากระบบ" : "ลบถาวร",
    true,
  );
  if (!ok || (await unwrap(deleteStaff(s.id))) !== true) return false;

  if (self) {
    ["token", "user", "userType"].forEach((k) => localStorage.removeItem(k));
    await Swal.fire({ title: "ลบบัญชีแล้ว", text: "กำลังออกจากระบบ…", icon: "success", timer: 1500, showConfirmButton: false });
    window.location.href = "/login";
  } else {
    await showSaved("ลบบัญชีแล้ว");
  }
  return true;
}
