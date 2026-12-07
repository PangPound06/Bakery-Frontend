import { authHeaders } from "@/lib/auth";

/** เรียก API หลังร้าน — แนบ token · คืนผลแบบ ok/message แทนการ throw */

const API = process.env.NEXT_PUBLIC_API_URL;

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

/** pick เลือกข้อมูลจาก body ที่สำเร็จ · ไม่สำเร็จใช้ message จาก backend (ApiResponse) */
export async function call<T>(path: string, pick: (body: Record<string, unknown>) => T, init?: RequestInit): Promise<ApiResult<T>> {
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

export const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});
