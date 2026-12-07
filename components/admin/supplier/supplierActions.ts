import Swal from "sweetalert2";
import { AMBER, confirmAction, esc, RED, unwrap } from "@/components/admin/shared/alerts";
import { formatBaht, PO_STATUS } from "./format";
import { changePoPayment, changePoStatus, deleteSupplier, toggleSupplier } from "./supplierApi";
import type { PoStatus, PurchaseOrder, Supplier } from "./types";

/** การกระทำที่ต้องถามยืนยันก่อน (SweetAlert) — คืนผลใหม่ หรือ null ถ้ายกเลิก/ไม่สำเร็จ (แจ้ง error ให้แล้ว) */

// ── PO ───────────────────────────────────────────────────────

/** ยังเปลี่ยนได้: รอดำเนินการ ↔ ยืนยันแล้ว → ได้รับแล้ว / ปฏิเสธ (สองอันหลังเป็นสถานะสุดท้าย) */
export async function pickPoStatus(po: PurchaseOrder): Promise<PurchaseOrder | null> {
  const options = Object.fromEntries(
    (Object.keys(PO_STATUS) as PoStatus[]).map((s) => [s, PO_STATUS[s].label]),
  );
  const { value } = await Swal.fire({
    title: `สถานะ ${po.poCode}`,
    input: "select",
    inputOptions: options,
    inputValue: po.status,
    showCancelButton: true,
    confirmButtonText: "บันทึก",
    cancelButtonText: "ยกเลิก",
    confirmButtonColor: AMBER,
    reverseButtons: true,
  });
  const next = value as PoStatus | undefined;
  if (!next || next === po.status) return null;

  if (next === "delivered" &&
      !(await confirmAction("ได้รับของครบแล้ว?", `${po.poCode} · ${formatBaht(po.total)}<br/><small>ระบบจะบันทึกวันที่รับ และคิดวันครบกำหนดชำระจากเงื่อนไขของ Supplier<br/>หลังจากนี้แก้รายการไม่ได้</small>`, "ยืนยันรับของ")))
    return null;
  if (next === "rejected" &&
      !(await confirmAction("ปฏิเสธ PO นี้?", `${po.poCode}<br/><small>PO ที่ปฏิเสธแล้วแก้ไขหรือเปลี่ยนสถานะไม่ได้ และไม่ต้องชำระเงิน</small>`, "ปฏิเสธ PO", true)))
    return null;

  return unwrap(changePoStatus(po.id, next));
}

export async function togglePoPaid(po: PurchaseOrder): Promise<PurchaseOrder | null> {
  const paying = po.paymentStatus !== "paid";
  const ok = paying
    ? await confirmAction("บันทึกว่าจ่ายแล้ว?", `${po.poCode} · ${esc(po.supplierName)}<br/><b>${formatBaht(po.total)}</b>`, "จ่ายแล้ว")
    : await confirmAction("ยกเลิกการบันทึกจ่าย?", `${po.poCode} จะกลับเป็น "ยังไม่ชำระ"`, "ยกเลิกการจ่าย", true);
  return ok ? unwrap(changePoPayment(po.id, paying ? "paid" : "unpaid")) : null;
}

// ── Supplier ─────────────────────────────────────────────────

export async function confirmToggleSupplier(s: Supplier): Promise<Supplier | null> {
  const suspending = s.status === "active";
  const ok = suspending
    ? await confirmAction("ระงับ Supplier?", `${esc(s.name)}<br/><small>สร้าง PO ใหม่ให้เจ้านี้ไม่ได้จนกว่าจะเปิดใช้อีกครั้ง</small>`, "ระงับ", true)
    : await confirmAction("เปิดใช้งาน Supplier?", esc(s.name), "เปิดใช้งาน");
  return ok ? unwrap(toggleSupplier(s.id)) : null;
}

/** true = ลบแล้ว */
export async function confirmDeleteSupplier(s: Supplier, poCount: number): Promise<boolean> {
  const warning = poCount > 0
    ? `<br/><span style="color:${RED}">ใบสั่งซื้อ ${poCount} ใบของเจ้านี้จะถูกลบไปด้วย (ประวัติการซื้อหาย)</span><br/><small>ถ้าแค่ไม่ใช้แล้ว แนะนำ "ระงับ" แทน</small>`
    : "";
  if (!(await confirmAction("ลบ Supplier ถาวร?", `<b>${esc(s.name)}</b>${warning}<br/><small>ย้อนกลับไม่ได้</small>`, "ลบถาวร", true)))
    return false;
  return (await unwrap(deleteSupplier(s.id))) === true;
}
