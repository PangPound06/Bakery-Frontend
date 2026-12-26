"use client";

import { useEffect, useRef, useState } from "react";
import { DELIVERED, fetchTracking, TRACK_POLL_MS, type Delivery } from "./index";

export type TrackingState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; delivery: Delivery };

/**
 * ข้อมูลการจัดส่งของ order — ดึงใหม่ทุก TRACK_POLL_MS ขณะแท็บเปิดอยู่ หยุดเองเมื่อส่งสำเร็จแล้ว
 * 404 = ไม่มี / ไม่ใช่ของเรา / ไม่ใช่แบบจัดส่ง
 */
export function useTracking(ordCode: string): TrackingState {
  const [state, setState] = useState<TrackingState>({ status: "loading" });
  const finished = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { ok, data } = await fetchTracking(ordCode);
        if (cancelled) return;
        if (!ok) return setState({ status: "missing" });
        const delivery = data.delivery as Delivery;
        finished.current = delivery.orderStatus === DELIVERED;
        setState({ status: "ready", delivery });
      } catch {
        // เน็ตหลุดชั่วคราว — คงข้อมูลเดิม รอบถัดไปลองใหม่
      }
    };
    void load();
    const refresh = () => {
      if (!finished.current && document.visibilityState === "visible") void load();
    };
    const timer = setInterval(refresh, TRACK_POLL_MS);
    document.addEventListener("visibilitychange", refresh); // กลับมาที่แท็บนี้ = เห็นข้อมูลล่าสุดทันที
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [ordCode]);

  return state;
}
