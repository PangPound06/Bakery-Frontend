import Swal from "sweetalert2";
import type { ApiResult } from "./adminApi";

/** กล่องแจ้งเตือน/ถามยืนยันของหลังร้าน (SweetAlert, ชุดสี amber) */

export const AMBER = "#f59e0b";
export const RED = "#ef4444";
const GRAY = "#6b7280";

/** ข้อความที่แอดมินพิมพ์เอง (ชื่อคน/ร้าน) ก่อนใส่ใน html ของ SweetAlert */
export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const showError = (message: string) =>
  Swal.fire({ title: "ทำรายการไม่สำเร็จ", text: message, icon: "error", confirmButtonColor: AMBER });

export const showSaved = (title: string) => Swal.fire({ title, icon: "success", timer: 1400, showConfirmButton: false });

/** แจ้ง error ถ้าไม่สำเร็จ แล้วคืนข้อมูล (หรือ null) */
export async function unwrap<T>(result: Promise<ApiResult<T>>): Promise<T | null> {
  const r = await result;
  if (r.ok) return r.data;
  await showError(r.message);
  return null;
}

/** ถามยืนยัน — html ต้อง esc() ข้อความที่ผู้ใช้พิมพ์เองก่อน */
export async function confirmAction(title: string, html: string, confirmText: string, danger = false) {
  const { isConfirmed } = await Swal.fire({
    title,
    html,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: danger ? RED : AMBER,
    cancelButtonColor: GRAY,
    reverseButtons: true,
  });
  return isConfirmed;
}

