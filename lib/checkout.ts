import { authHeaders } from "@/lib/auth";
import type { LatLng } from "@/lib/delivery";
import type { Fulfillment } from "@/lib/receive";
import { t } from "@/lib/i18n";

/**
 * ข้อมูลหน้า checkout ออนไลน์ — ทุกตัวเลขมาจาก server (หน้าเว็บไม่คิดราคาเอง)
 */

const API = process.env.NEXT_PUBLIC_API_URL;

export interface SummaryItem {
  productId: number;
  productName: string;
  image: string | null;
  selectedOption: string | null;
  note: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface CheckoutSummary {
  items: SummaryItem[];
  subtotal: number;
  /** มารับที่ร้าน = 0 */
  shipping: number;
  total: number;
}

/** ช่วงเวลารับสินค้า (ReceiveSlotService) — value ส่งกลับไปเป็น receiveAt */
export interface ReceiveSlot {
  value: string;
  day: "today" | "tomorrow";
  /** "10:30" */
  time: string;
}

export interface PickupBranch {
  id: number;
  name: string;
  address?: string | null;
  hours?: string | null;
  /** ของในตะกร้าที่สาขานี้มีไม่พอ (null = มีครบ) */
  missing?: string | null;
}

export interface ReceiveOptions {
  asapAvailable: boolean;
  slots: ReceiveSlot[];
  branches: PickupBranch[];
}

/** ค่า receiveAt ของ "เร็วที่สุด" */
export const ASAP = "asap";

export class UnauthorizedError extends Error {
  constructor() {
    super("unauthorized");
  }
}

/** ผลการโหลดยอด — cartEmpty = ตะกร้าว่าง (ควรกลับไปหน้าตะกร้า) */
export type SummaryResult = { ok: true; summary: CheckoutSummary } | { ok: false; message: string; cartEmpty: boolean };

export async function fetchSummary(fulfillment: Fulfillment): Promise<SummaryResult> {
  const res = await fetch(`${API}/api/checkout/summary?fulfillment=${fulfillment}`, { headers: authHeaders() });
  if (res.status === 401) throw new UnauthorizedError();
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.success) return { ok: true, summary: data.summary as CheckoutSummary };
  const message: string = data.error || t("ไม่สามารถโหลดข้อมูลคำสั่งซื้อได้");
  return { ok: false, message, cartEmpty: message.includes("ว่าง") };
}

export async function fetchReceiveOptions(): Promise<ReceiveOptions> {
  const res = await fetch(`${API}/api/checkout/receive-options`, { headers: authHeaders() });
  if (!res.ok) throw new Error(`receive-options ${res.status}`);
  const data = await res.json();
  return {
    asapAvailable: data.asapAvailable === true,
    slots: Array.isArray(data.slots) ? data.slots : [],
    branches: Array.isArray(data.branches) ? data.branches : [],
  };
}

/** หมุดนี้ส่งจากสาขาไหน (BranchPicker.quote) — /intent ตัดสินใหม่อีกครั้งตอนเริ่มจ่าย */
export interface DeliveryQuote {
  /** NO_BRANCH = ร้านยังไม่ตั้งพิกัดสาขา (สั่งได้ แต่บอกสาขาไม่ได้) */
  status: "OK" | "OUT_OF_RANGE" | "OUT_OF_STOCK" | "NO_BRANCH";
  branchName: string | null;
  km: number | null;
  maxKm: number;
  missing: string | null;
}

/** พิกัดบ้านส่งใน body ไม่ใส่ใน URL (URL ถูกเก็บใน log) */
export async function fetchDeliveryQuote(pin: LatLng): Promise<DeliveryQuote> {
  const res = await fetch(`${API}/api/checkout/delivery-branch`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(pin),
  });
  if (!res.ok) throw new Error(`delivery-branch ${res.status}`);
  return res.json();
}

/** ที่อยู่ภาษาไทยของหมุด — null = หาไม่ได้ ให้ลูกค้าพิมพ์เอง */
export async function fetchPinAddress(pin: LatLng): Promise<string | null> {
  try {
    const res = await fetch(`${API}/api/checkout/pin-address`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(pin),
    });
    return res.ok ? ((await res.json()).address ?? null) : null;
  } catch {
    return null;
  }
}

// ─── เบอร์โทร (ต้องตรงกับ ReceiveDetailsService: ตัวเลข 9–10 หลัก ขึ้นต้นด้วย 0) ───

export interface PhoneCheck {
  valid: boolean;
  tone: "neutral" | "error" | "ok";
  help: string;
}

/**
 * @param digits ตัวเลขที่กรอก (ตัดอักขระอื่นออกแล้ว)
 * @param typedOther ลูกค้าพิมพ์อักขระที่ไม่ใช่ตัวเลขมาด้วย
 */
export function checkPhone(digits: string, typedOther: boolean): PhoneCheck {
  if (typedOther) return { valid: false, tone: "error", help: t("ช่องนี้รับเฉพาะตัวเลข") };
  if (digits.length === 0) return { valid: false, tone: "neutral", help: t("ตัวเลข 10 หลัก (เบอร์บ้าน 9 หลัก)") };
  if (digits[0] !== "0") return { valid: false, tone: "error", help: t("ต้องขึ้นต้นด้วย 0") };
  if (digits.length < 9) return { valid: false, tone: "neutral", help: t("อีก {v0} หลัก", { v0: 10 - digits.length }) };
  return { valid: true, tone: "ok", help: t("เบอร์ถูกต้อง") };
}

/** "0812345678" → "081-234-5678", "021234567" → "02-123-4567" */
export const formatPhone = (d: string) =>
  d.length === 9 && d.startsWith("02")
    ? `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`
    : d.slice(0, 3) + (d.length > 3 ? `-${d.slice(3, 6)}` : "") + (d.length > 6 ? `-${d.slice(6)}` : "");
