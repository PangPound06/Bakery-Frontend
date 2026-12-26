"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveAstarRoute, SHIPPING, type Delivery, type LatLng } from "./index";
import { haversine, MAX_ASTAR_METERS, type AstarResult } from "./astar";
import type { AstarRequest } from "./astar.worker";
import { OFF_ROUTE_M, progressOn } from "./road";

/** ข้อมูลถนน (Overpass API ฟรี ไม่ต้องมี key) — เปลี่ยน/ปิดได้ที่ env ใน Vercel ("off" = ปิด) */
const ENDPOINT = process.env.NEXT_PUBLIC_OVERPASS_URL || "https://overpass-api.de/api/interpreter";
const TIMEOUT_MS = 60_000;
/** เว้นระหว่างการคำนวณของออเดอร์เดียวกัน */
const RETRY_MS = 30_000;
/** ไม่สำเร็จติดกันเท่านี้ = หยุดลองเอง (กดลองใหม่ได้) — ไม่ยิงบริการฟรีซ้ำไม่รู้จบ */
const MAX_FAILURES = 3;

export type AstarState = "idle" | "working" | "failed";

const reachable = (from: LatLng, to: LatLng) =>
  haversine([from.lat, from.lng], [to.lat, to.lng]) <= MAX_ASTAR_METERS;

/**
 * จุดเริ่มที่ต้องคำนวณ A* ของออเดอร์นี้ — null = ไม่ต้องทำอะไร
 * ยังไม่มีผล A* → จากร้าน · ไรเดอร์ออกนอกเส้นทาง → จากจุดที่ไรเดอร์อยู่
 */
function startOf(d: Delivery): LatLng | null {
  if (ENDPOINT === "off" || d.orderStatus !== SHIPPING || !d.origin || !d.destination) return null;
  if (d.astarMeters === null) return reachable(d.origin, d.destination) ? d.origin : null;
  if (!d.rider || !d.route || d.route.length < 2 || !reachable(d.rider, d.destination)) return null;
  return progressOn(d.route, d.rider).offBy > OFF_ROUTE_M ? d.rider : null;
}

/** worker ตัวเดียวทั้งหน้า — เก็บข้อมูลถนนที่โหลดแล้วไว้ใช้ซ้ำ (เรียกทีละงาน) */
let worker: Worker | null = null;

const runWorker = (from: LatLng, to: LatLng) =>
  new Promise<AstarResult | null>((resolve) => {
    const current = (worker ??= new Worker(new URL("./astar.worker.ts", import.meta.url), { type: "module" }));
    const finish = (result: AstarResult | null, broken: boolean) => {
      clearTimeout(timer);
      if (broken) {
        current.terminate();
        worker = null;
      }
      resolve(result);
    };
    const timer = setTimeout(() => finish(null, true), TIMEOUT_MS);
    current.onmessage = (event: MessageEvent<AstarResult | null>) => finish(event.data, false);
    current.onerror = () => finish(null, true);
    current.postMessage({ endpoint: ENDPOINT, from, to } satisfies AstarRequest);
  });

/**
 * หา A* ในเครื่องไรเดอร์ให้ทุกออเดอร์ที่กำลังส่งโดยอัตโนมัติ แล้วเก็บที่ server (BUSINESS_RULES.md ข้อ 11)
 * ทำทีละออเดอร์ · jobs ที่เข้ามาใหม่ทุกรอบเป็นจังหวะตรวจว่ามีงานต้องทำไหม
 *
 * @param onSaved เก็บเส้นทางแล้ว — โหลดรายการใหม่
 */
export function useAstar(jobs: Delivery[], onSaved: () => void) {
  const [states, setStates] = useState<Record<number, AstarState>>({});
  const attempts = useRef(new Map<number, { at: number; failures: number }>());
  const busy = useRef(false);

  const compute = useCallback(
    async (d: Delivery, from: LatLng) => {
      if (busy.current || !d.destination) return;
      busy.current = true;
      const failures = attempts.current.get(d.orderId)?.failures ?? 0;
      const set = (state: AstarState) => setStates((all) => ({ ...all, [d.orderId]: state }));
      set("working");
      const result = await runWorker(from, d.destination);
      const saved = result !== null && (await saveAstarRoute(d.orderId, result).catch(() => ({ ok: false }))).ok;
      attempts.current.set(d.orderId, { at: Date.now(), failures: saved ? 0 : failures + 1 });
      busy.current = false;
      set(saved ? "idle" : "failed");
      if (saved) onSaved();
    },
    [onSaved],
  );

  useEffect(() => {
    for (const job of jobs) {
      const last = attempts.current.get(job.orderId);
      if (last && (last.failures >= MAX_FAILURES || Date.now() - last.at < RETRY_MS)) continue;
      const from = startOf(job);
      if (from) return void compute(job, from);
    }
  }, [jobs, compute]);

  return {
    stateOf: (d: Delivery): AstarState => (startOf(d) ? (states[d.orderId] ?? "idle") : "idle"),
    retry: (d: Delivery) => {
      attempts.current.delete(d.orderId);
      const from = startOf(d);
      if (from) void compute(d, from);
    },
  };
}
