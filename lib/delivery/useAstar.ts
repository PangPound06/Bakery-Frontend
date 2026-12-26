"use client";

import { useRef, useState } from "react";
import { saveAstarRoute, SHIPPING, type Delivery, type LatLng } from "./index";
import { haversine, MAX_ASTAR_METERS, type AstarResult } from "./astar";
import type { AstarRequest } from "./astar.worker";

/** ข้อมูลถนน (Overpass API ฟรี ไม่ต้องมี key) — เปลี่ยน/ปิดได้ที่ env ใน Vercel ("off" = ปิด) */
const ENDPOINT = process.env.NEXT_PUBLIC_OVERPASS_URL || "https://overpass-api.de/api/interpreter";
const TIMEOUT_MS = 60_000;

export type AstarState = "idle" | "working" | "failed";

/** ยังไม่มีผล A* และอยู่ในระยะที่คำนวณได้ */
export const needsAstar = (d: Delivery) =>
  ENDPOINT !== "off" &&
  d.orderStatus === SHIPPING &&
  d.routeSource !== "astar" &&
  d.origin !== null &&
  d.destination !== null &&
  haversine([d.origin.lat, d.origin.lng], [d.destination.lat, d.destination.lng]) <= MAX_ASTAR_METERS;

const runWorker = (from: LatLng, to: LatLng) =>
  new Promise<AstarResult | null>((resolve) => {
    const worker = new Worker(new URL("./astar.worker.ts", import.meta.url), { type: "module" });
    const finish = (result: AstarResult | null) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), TIMEOUT_MS);
    worker.onmessage = (event: MessageEvent<AstarResult | null>) => finish(event.data);
    worker.onerror = () => finish(null);
    worker.postMessage({ endpoint: ENDPOINT, from, to } satisfies AstarRequest);
  });

/**
 * คำนวณ A* ในเครื่องไรเดอร์แล้วเก็บที่ server (BUSINESS_RULES.md ข้อ 11)
 * เรียกเฉพาะเครื่องที่กดเริ่มจัดส่ง/กดปุ่มเอง — เครื่องอื่นที่เปิดหน้านี้ไม่ต้องโหลดข้อมูลถนนซ้ำ
 *
 * @param onSaved เก็บเส้นทางแล้ว — โหลดรายการใหม่
 */
export function useAstar(onSaved: () => void) {
  const [states, setStates] = useState<Record<number, AstarState>>({});
  const running = useRef(new Set<number>());

  const compute = async (d: Delivery) => {
    if (!needsAstar(d) || !d.origin || !d.destination || running.current.has(d.orderId)) return;
    running.current.add(d.orderId);
    const set = (state: AstarState) => setStates((all) => ({ ...all, [d.orderId]: state }));
    set("working");
    const result = await runWorker(d.origin, d.destination);
    const saved = result !== null && (await saveAstarRoute(d.orderId, result).catch(() => ({ ok: false }))).ok;
    running.current.delete(d.orderId);
    set(saved ? "idle" : "failed");
    if (saved) onSaved();
  };

  return { stateOf: (orderId: number): AstarState => states[orderId] ?? "idle", compute };
}
