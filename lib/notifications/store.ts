"use client";

import { useSyncExternalStore } from "react";
import { authHeaders, getToken } from "@/lib/auth";
import type { AppNotification } from "./stages";

/**
 * ที่เก็บการแจ้งเตือนกลางของทั้งเว็บ — กระดิ่งทุกตัวและหน้ารายการใช้ข้อมูลชุดเดียวกัน
 *
 * ดึงใหม่ทุก POLL_MS ขณะมีหน้าจอใช้อยู่และแท็บเปิดอยู่ (ซ่อนแท็บ = หยุด, กลับมา = ดึงทันที)
 * ไม่ login หรือ token หมดอายุ = ว่างเปล่าเงียบ ๆ (ไม่เด้งไปหน้า login เหมือน lib/api)
 */
const POLL_MS = 15_000;
const BASE = `${process.env.NEXT_PUBLIC_API_URL}/api/notifications`;

export interface NotificationState {
  items: AppNotification[];
  unread: number;
  /** โหลดครั้งแรกเสร็จแล้วหรือยัง — ใช้ตัดสินว่าจะแสดงโครงร่างไหม */
  loaded: boolean;
}

const EMPTY: NotificationState = { items: [], unread: 0, loaded: false };

let state: NotificationState = EMPTY;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function setState(next: NotificationState) {
  state = next;
  listeners.forEach((l) => l());
}

export async function refreshNotifications() {
  if (!getToken()) return setState({ ...EMPTY, loaded: true });
  try {
    const res = await fetch(BASE, { headers: authHeaders(), cache: "no-store" });
    if (!res.ok) return setState({ ...EMPTY, loaded: true });
    const data: { notifications: AppNotification[]; unread: number } = await res.json();
    setState({ items: data.notifications ?? [], unread: data.unread ?? 0, loaded: true });
  } catch {
    // เน็ตหลุดชั่วคราว — คงข้อมูลเดิมไว้ รอบถัดไปลองใหม่
  }
}

async function post(path: string) {
  try {
    await fetch(`${BASE}${path}`, { method: "POST", headers: authHeaders() });
  } catch {
    // รอบดึงถัดไปจะแก้ให้ตรงกับ server เอง
  }
}

export function markNotificationRead(id: number) {
  const target = state.items.find((n) => n.id === id);
  if (!target || target.read) return;
  setState({
    ...state,
    items: state.items.map((n) => (n.id === id ? { ...n, read: true } : n)),
    unread: Math.max(0, state.unread - 1),
  });
  void post(`/${id}/read`);
}

export function markAllNotificationsRead() {
  if (state.unread === 0) return;
  setState({ ...state, items: state.items.map((n) => ({ ...n, read: true })), unread: 0 });
  void post("/read-all");
}

const onVisibility = () => {
  if (document.visibilityState === "visible") void refreshNotifications();
};

function start() {
  void refreshNotifications();
  timer = setInterval(() => {
    if (document.visibilityState === "visible") void refreshNotifications();
  }, POLL_MS);
  document.addEventListener("visibilitychange", onVisibility);
  // login / logout ในแท็บนี้หรือแท็บอื่น
  window.addEventListener("userStatusChanged", refreshNotifications);
  window.addEventListener("storage", refreshNotifications);
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  document.removeEventListener("visibilitychange", onVisibility);
  window.removeEventListener("userStatusChanged", refreshNotifications);
  window.removeEventListener("storage", refreshNotifications);
}

/** เริ่มดึงเมื่อมีผู้ใช้คนแรก หยุดเมื่อไม่มีใครใช้แล้ว */
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stop();
  };
}

export function useNotifications(): NotificationState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
}
