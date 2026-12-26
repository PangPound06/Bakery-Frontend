import { authHeaders } from "@/lib/auth";
import { t } from "@/lib/i18n";
import type { AstarResult } from "./astar";

/** พิกัด (องศา) */
export interface LatLng {
  lat: number;
  lng: number;
}

/** ข้อมูลการจัดส่งจาก backend (DeliveryController.toJson) — ค่าที่ไม่มีเป็น null */
export interface Delivery {
  orderId: number;
  ordCode: string;
  orderStatus: string;
  receiverName: string | null;
  receiverAddress: string | null;
  /** สาขาที่รับผิดชอบ (null = ไม่ระบุสาขา) */
  branchId: number | null;
  branchName: string | null;
  destination: LatLng | null;
  origin: LatLng | null;
  originName: string | null;
  rider: LatLng | null;
  riderUpdatedAt: string | null;
  /** [[lat,lng], ...] */
  route: [number, number][] | null;
  routeSource: "astar" | "straight" | null;
  routeMeters: number | null;
  remainingMeters: number | null;
  etaSeconds: number | null;
  /** ความเร็วที่ใช้คิดเวลาถึง (เมตร/วินาที) */
  speedMps: number | null;
  /** true = เฉลี่ยจากการส่งจริงของร้าน, false = ค่าประมาณ */
  speedMeasured: boolean | null;
  astarMeters: number | null;
  astarNodes: number | null;
  startedAt: string | null;
  completedAt: string | null;
}

export const SHIPPING = "shipping";
export const DELIVERED = "delivered";

/** ลูกค้าดึงข้อมูลอีกครั้งทุกเท่านี้ / ไรเดอร์ส่งตำแหน่งถี่สุดเท่านี้ */
export const TRACK_POLL_MS = 5_000;
export const RIDER_SEND_MS = 5_000;

const API = process.env.NEXT_PUBLIC_API_URL;

async function call(path: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...authHeaders(), ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/** ข้อความ error จาก backend (ApiResponse ใช้ message) */
export const errorOf = (data: Record<string, unknown>, fallback: string) =>
  typeof data.message === "string" ? data.message : fallback;

export const fetchTracking = (ordCode: string) => call(`/api/delivery/track/${encodeURIComponent(ordCode)}`);
/** branch: "all" | "none" | id สาขา */
export const fetchJobs = (branch = "all") => call(`/api/admin/delivery/jobs?branch=${encodeURIComponent(branch)}`);
export const startDelivery = (orderId: number) => call(`/api/admin/delivery/${orderId}/start`, { method: "POST" });
/** ผล A* จากเครื่องไรเดอร์ (server คิดระยะทางเองจากเส้น) */
export const saveAstarRoute = (orderId: number, { path, expanded }: AstarResult) =>
  call(`/api/admin/delivery/${orderId}/route`, { method: "POST", body: JSON.stringify({ path, nodes: expanded }) });
export const completeDelivery = (orderId: number) => call(`/api/admin/delivery/${orderId}/complete`, { method: "POST" });
export const sendRiderLocation = (orderId: number, at: LatLng) =>
  call(`/api/admin/delivery/${orderId}/location`, { method: "POST", body: JSON.stringify(at) });

/** ติดตามบนแผนที่ได้ไหม — เฉพาะแบบจัดส่ง (ไม่ใช่มารับที่ร้าน) ช่วงกำลังจัดส่ง */
export const canTrack = (o: { orderStatus: string; fulfillment?: string | null }) =>
  o.orderStatus === SHIPPING && o.fulfillment !== "pickup";

/** หน้าติดตามของ order */
export const trackHref = (ordCode: string) => `/user/orders/track/${encodeURIComponent(ordCode)}`;

/** "1.2 กม." / "350 ม." */
export function formatDistance(meters: number | null): string {
  if (meters === null) return "–";
  return meters >= 1000
    ? t("{n} กม.", { n: (meters / 1000).toFixed(1) })
    : t("{n} ม.", { n: Math.round(meters) });
}

/** นาทีที่เหลือ (ปัดขึ้น อย่างน้อย 1) */
export const etaMinutes = (seconds: number | null) => (seconds === null ? null : Math.max(1, Math.ceil(seconds / 60)));
