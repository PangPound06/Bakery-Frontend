import type { DateRange, PoPayment, PoStatus, PurchaseOrder } from "./types";

/** ฟังก์ชันล้วนของหน้า Supplier (ไม่มี state / ไม่เรียก API) */

export const formatBaht = (n: number) =>
  `฿${n.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** 2.5 → "2.5" · 1000 → "1,000" */
export const formatQty = (n: number) => n.toLocaleString("th-TH", { maximumFractionDigits: 3 });

/** "2026-12-07..." → "7 ธ.ค. 69" */
export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso.slice(0, 10) + "T00:00:00").toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" }) : "-";

/** "2026-12" → "ธ.ค. 69" */
export const formatMonth = (ym: string) =>
  new Date(`${ym}-01T00:00:00`).toLocaleDateString("th-TH", { month: "short", year: "2-digit" });

/** วันที่ท้องถิ่นแบบ YYYY-MM-DD (ไม่ใช้ toISOString เพราะเป็น UTC) */
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const today = () => isoDate(new Date());

/** ช่วงวันที่สำเร็จรูปของรายงาน — ย้อนหลังนับรวมเดือนนี้ */
export const RANGE_PRESETS: { label: string; range: () => DateRange }[] = [
  { label: "เดือนนี้", range: () => monthsBack(0) },
  { label: "3 เดือน", range: () => monthsBack(2) },
  { label: "6 เดือน", range: () => monthsBack(5) },
  { label: "ปีนี้", range: () => ({ from: `${new Date().getFullYear()}-01-01`, to: today() }) },
];

function monthsBack(n: number): DateRange {
  const now = new Date();
  return { from: isoDate(new Date(now.getFullYear(), now.getMonth() - n, 1)), to: today() };
}

// ── สถานะ ───────────────────────────────────────────────────

export const PO_STATUS: Record<PoStatus, { label: string; badge: string }> = {
  pending: { label: "รอดำเนินการ", badge: "bg-amber-100 text-amber-800" },
  confirmed: { label: "ยืนยันแล้ว", badge: "bg-blue-100 text-blue-800" },
  delivered: { label: "ได้รับแล้ว", badge: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "ปฏิเสธ", badge: "bg-red-100 text-red-800" },
};

export const PAYMENT: Record<PoPayment, { label: string; badge: string }> = {
  unpaid: { label: "ยังไม่ชำระ", badge: "bg-amber-100 text-amber-800" },
  paid: { label: "ชำระแล้ว", badge: "bg-emerald-100 text-emerald-800" },
  cancelled: { label: "ไม่ต้องชำระ", badge: "bg-gray-100 text-gray-600" },
};

/** รับของแล้ว / ปฏิเสธแล้ว — แก้ไม่ได้ (ตรงกับ backend PoStatus.isFinal) */
export const isFinal = (po: PurchaseOrder) => po.status === "delivered" || po.status === "rejected";

/** หนี้ค้างจ่าย = รับของแล้วแต่ยังไม่จ่าย */
export const isOutstanding = (po: PurchaseOrder) => po.status === "delivered" && po.paymentStatus === "unpaid";

/** จำนวนวันจากวันนี้ถึงวันครบกำหนด (ติดลบ = เลยกำหนด) */
export const daysUntil = (date: string) =>
  Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86_400_000);

export const isOverdue = (po: PurchaseOrder) => isOutstanding(po) && po.dueDate !== null && daysUntil(po.dueDate) < 0;

/** "แป้งสาลี 10 กก." หรือ "แป้งสาลี 10 กก. และอีก 2 รายการ" */
export const lineSummary = (po: PurchaseOrder) => {
  const [first, ...rest] = po.lines;
  if (!first) return "-";
  const head = `${first.itemName} ${formatQty(first.qty)} ${first.unit}`;
  return rest.length ? `${head} และอีก ${rest.length} รายการ` : head;
};

export const sumTotal = (pos: PurchaseOrder[]) => pos.reduce((s, p) => s + p.total, 0);

/** ราคาล่าสุดที่เคยซื้อรายการนี้ — จาก Supplier เดียวกันก่อน ไม่มีค่อยใช้ของเจ้าอื่น (pos เรียงใหม่สุดก่อนตามที่ backend ส่งมา) */
export function lastPriceOf(pos: PurchaseOrder[], supplyItemId: number, supplierId: number): number | null {
  const bought = pos.filter((p) => p.status !== "rejected");
  for (const sameSupplier of [true, false]) {
    for (const po of bought) {
      if (sameSupplier && po.supplierId !== supplierId) continue;
      const line = po.lines.find((l) => l.supplyItemId === supplyItemId);
      if (line) return line.unitPrice;
    }
  }
  return null;
}
