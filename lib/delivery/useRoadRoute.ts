"use client";

import { useEffect, useRef, useState } from "react";
import { SHIPPING, type Delivery, type LatLng } from "./index";
import { fetchRoad, lengthOf, progressOn, type Path, type Road } from "./road";

/** ไรเดอร์ห่างจากเส้นเกินนี้ (เมตร) = ใช้ทางอื่นแล้ว หาเส้นทางใหม่จากจุดที่อยู่ */
const OFF_ROUTE_M = 200;
/** ถามเส้นทางถี่สุดเท่านี้ (หาไม่ได้ก็รอเท่านี้ก่อนลองใหม่) */
const RETRY_MS = 30_000;
/** 25 กม./ชม. — ใช้เมื่อไม่มีเวลาจากผู้ให้บริการเส้นทาง (ตรงกับ RouteProgress ของ backend) */
const DEFAULT_SPEED_MPS = 25_000 / 3600;

export interface RoadRoute {
  /** ทั้งเส้นจากร้านถึงบ้าน (null = ยังไม่มี) */
  full: Path | null;
  /** ช่วงที่เหลือจากไรเดอร์ถึงบ้าน */
  ahead: Path | null;
  /** เส้นตรงชั่วคราว ไม่ใช่เส้นทางจริง */
  approximate: boolean;
  source: Delivery["routeSource"] | "osrm";
  totalMeters: number | null;
  remainingMeters: number | null;
  etaSeconds: number | null;
}

/**
 * เส้นทางตามถนน from → to · undefined = ยังไม่ได้คำตอบ, null = หาไม่ได้
 *
 * ถามใหม่เฉพาะตอน from ออกนอกเส้นที่มีอยู่ และไม่ถี่เกิน RETRY_MS
 * @param version เปลี่ยนทุกครั้งที่ข้อมูลใหม่เข้ามา (10–30 วินาที) — ใช้เป็นจังหวะลองใหม่ ไม่ต้องตั้ง timer เอง
 */
function useRoad(from: LatLng | null, to: LatLng | null, version: unknown): Road | null | undefined {
  const [road, setRoad] = useState<Road | null>();
  const askedAt = useRef(0);

  useEffect(() => {
    if (!from || !to) return;
    if (road && progressOn(road.path, from).offBy <= OFF_ROUTE_M) return;
    if (Date.now() - askedAt.current < RETRY_MS) return;
    askedAt.current = Date.now();
    void fetchRoad(from, to).then((found) => setRoad((old) => found ?? old ?? null));
  }, [from, to, version, road]);

  return road;
}

/**
 * เส้นทางที่แสดงบนแผนที่ติดตาม (BUSINESS_RULES.md ข้อ 11)
 *
 * backend หาเส้นทางบนถนนได้ (A* / OpenRouteService) → ใช้ของ backend
 * backend ได้แค่เส้นตรง → เบราว์เซอร์ถาม OSRM เอง · ไรเดอร์ออกนอกเส้นทาง → หาเส้นใหม่จากจุดที่ไรเดอร์อยู่
 */
export function useRoadRoute(d: Delivery): RoadRoute {
  const onlyStraight = d.routeSource === "straight";
  const osrm = useRoad(onlyStraight ? d.origin : null, d.destination, d);
  const base = onlyStraight ? osrm : null; // ได้ผล A* มาทีหลังแล้ว เลิกใช้เส้นของ OSRM
  const searching = onlyStraight && base === undefined;

  const full = onlyStraight ? (base?.path ?? d.route) : d.route;
  const approximate = onlyStraight && !base;
  const rider = d.orderStatus === SHIPPING ? d.rider : null;

  const onFull = full && full.length > 1 && rider ? progressOn(full, rider) : null;
  const strayed = !approximate && onFull !== null && onFull.offBy > OFF_ROUTE_M;
  const reroute = useRoad(strayed ? rider : null, d.destination, d);

  if (searching || !full || full.length < 2)
    return {
      full: null,
      ahead: null,
      approximate: false,
      source: d.routeSource,
      totalMeters: d.routeMeters,
      remainingMeters: d.remainingMeters,
      etaSeconds: d.etaSeconds,
    };

  const detour = strayed && rider && reroute ? progressOn(reroute.path, rider) : null;
  const current = detour ?? onFull;
  const ahead = current?.ahead ?? full;
  const road = detour ? reroute : base;
  const remainingMeters = lengthOf(ahead) + (current?.offBy ?? 0);
  const speed = road?.seconds
    ? road.meters / road.seconds
    : d.orsMeters && d.orsSeconds
      ? d.orsMeters / d.orsSeconds
      : DEFAULT_SPEED_MPS;

  return {
    full,
    ahead,
    approximate,
    source: base ? "osrm" : d.routeSource,
    totalMeters: base?.meters ?? d.routeMeters,
    remainingMeters,
    etaSeconds: remainingMeters / speed,
  };
}
