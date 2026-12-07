import { authHeaders } from "@/lib/auth";
import type {
  DateRange,
  PoPayment,
  PoStatus,
  PurchaseOrder,
  PurchaseReport,
  Supplier,
  SupplierForm,
  SupplyItem,
  SupplyItemForm,
} from "./types";

/** เรียก API ของหน้า Supplier — ทุกตัวต้องเป็นแอดมิน (SecurityConfig) */

const API = process.env.NEXT_PUBLIC_API_URL;

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

async function call<T>(path: string, pick: (body: Record<string, unknown>) => T, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...authHeaders(), ...(init?.headers ?? {}) },
      cache: "no-store",
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, message: typeof body.message === "string" ? body.message : `เกิดข้อผิดพลาด (${res.status})` };
    return { ok: true, data: pick(body) };
  } catch {
    return { ok: false, message: "เชื่อมต่อ server ไม่ได้" };
  }
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

// ── Supplier (API เดิม: ตอบเป็น entity / array ตรงๆ) ──────────────

/** โหลดทั้งหมดครั้งเดียวแล้วค้นหา/กรองในหน้า (ร้านมี Supplier ไม่กี่ราย) */
export const fetchSuppliers = () =>
  call("/api/suppliers", (body) => (Array.isArray(body) ? (body as Supplier[]) : []));

export const createSupplier = (form: SupplierForm) =>
  call("/api/suppliers", (body) => body as unknown as Supplier, json("POST", form));

export const updateSupplier = (id: number, form: SupplierForm) =>
  call(`/api/suppliers/${id}`, (body) => body as unknown as Supplier, json("PUT", form));

export const toggleSupplier = (id: number) =>
  call(`/api/suppliers/${id}/toggle-status`, (body) => body as unknown as Supplier, json("PATCH"));

export const deleteSupplier = (id: number) => call(`/api/suppliers/${id}`, () => true, json("DELETE"));

// ── รายการวัตถุดิบ ───────────────────────────────────────────

const item = (body: Record<string, unknown>) => body.item as SupplyItem;

export const fetchSupplyItems = () => call("/api/supply-items", (body) => (body.items ?? []) as SupplyItem[]);

export const createSupplyItem = (form: SupplyItemForm) => call("/api/supply-items", item, json("POST", form));

export const updateSupplyItem = (id: number, form: SupplyItemForm) =>
  call(`/api/supply-items/${id}`, item, json("PUT", form));

export const toggleSupplyItem = (id: number) => call(`/api/supply-items/${id}/toggle-active`, item, json("PATCH"));

// ── PO ───────────────────────────────────────────────────────

export interface PoLinesPayload {
  note: string;
  lines: { supplyItemId: number; qty: number; unitPrice: number }[];
}

const po = (body: Record<string, unknown>) => body.purchaseOrder as PurchaseOrder;

export const fetchPurchaseOrders = () =>
  call("/api/purchase-orders", (body) => (body.purchaseOrders ?? []) as PurchaseOrder[]);

export const createPurchaseOrder = (supplierId: number, payload: PoLinesPayload) =>
  call("/api/purchase-orders", po, json("POST", { supplierId, ...payload }));

export const updatePurchaseOrderLines = (id: number, payload: PoLinesPayload) =>
  call(`/api/purchase-orders/${id}/lines`, po, json("PUT", payload));

export const changePoStatus = (id: number, status: PoStatus) =>
  call(`/api/purchase-orders/${id}/status`, po, json("PATCH", { status }));

export const changePoPayment = (id: number, paymentStatus: Exclude<PoPayment, "cancelled">) =>
  call(`/api/purchase-orders/${id}/payment-status`, po, json("PATCH", { paymentStatus }));

// ── รายงาน / export ──────────────────────────────────────────

const rangeQuery = ({ from, to }: DateRange) => new URLSearchParams({ from, to }).toString();

export const fetchReport = (range: DateRange) =>
  call(`/api/purchase-orders/report?${rangeQuery(range)}`, (body) => body.report as PurchaseReport);

/** ดาวน์โหลด CSV (ต้องแนบ token จึงโหลดผ่าน fetch แล้วสร้างลิงก์ชั่วคราว) */
export async function downloadPurchaseCsv(range: DateRange): Promise<ApiResult<null>> {
  try {
    const res = await fetch(`${API}/api/purchase-orders/export?${rangeQuery(range)}`, {
      headers: authHeaders(),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, message: (await res.text()) || `ดาวน์โหลดไม่สำเร็จ (${res.status})` };
    const url = URL.createObjectURL(await res.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = `purchase-orders_${range.from}_${range.to}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1_000); // ให้เบราว์เซอร์เริ่มดาวน์โหลดก่อน
    return { ok: true, data: null };
  } catch {
    return { ok: false, message: "เชื่อมต่อ server ไม่ได้" };
  }
}
