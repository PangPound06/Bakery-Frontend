"use client";

import { useEffect, useRef, useState } from "react";
import { RIDER_SEND_MS, sendRiderLocation } from "./index";

export type BroadcastState =
  | { status: "off" }
  | { status: "waiting" }
  | { status: "sending"; lastSentAt: number }
  | { status: "denied" };

type GpsState = Exclude<BroadcastState, { status: "off" }>;

/**
 * มือถือไรเดอร์ส่งตำแหน่ง GPS ให้ทุก order ที่กำลังส่ง — ไม่ถี่เกิน RIDER_SEND_MS
 *
 * ใช้ watchPosition (ได้ตำแหน่งใหม่เมื่อขยับ) ปิดเองเมื่อไม่มี order ที่กำลังส่งแล้ว
 * หมายเหตุ: เบราว์เซอร์มือถือหยุด GPS เมื่อล็อกจอ/สลับแอป — ต้องเปิดหน้านี้ค้างไว้ระหว่างส่ง
 */
export function useRiderBroadcast(orderIds: number[]): BroadcastState {
  const [gps, setGps] = useState<GpsState>({ status: "waiting" });
  const lastSent = useRef(0);
  const key = orderIds.join(",");

  useEffect(() => {
    if (!key || !("geolocation" in navigator)) return;
    const ids = key.split(",").map(Number);
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastSent.current < RIDER_SEND_MS) return;
        lastSent.current = now;
        const at = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        void Promise.all(ids.map((id) => sendRiderLocation(id, at).catch(() => null)));
        setGps({ status: "sending", lastSentAt: now });
      },
      () => setGps({ status: "denied" }),
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [key]);

  if (!key) return { status: "off" };
  if (typeof navigator !== "undefined" && !("geolocation" in navigator)) return { status: "denied" };
  return gps;
}
