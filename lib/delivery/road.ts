import type { LatLng } from "./index";
import { createRequestQueue } from "@/lib/requestQueue";

/** [lat, lng] ต่อกันเป็นเส้น */
export type Path = [number, number][];

export interface Road {
  path: Path;
  meters: number;
  seconds: number;
}

/**
 * เส้นทางตามถนนจาก OSRM ของ FOSSGIS (ข้อมูล OpenStreetMap ฟรี ไม่ต้องมี key)
 *
 * เงื่อนไข https://routing.openstreetmap.de/about.html — ไม่เกิน 1 ครั้งต่อวินาที ห้ามใช้หนัก
 * และต้องแสดงเครดิตบนแผนที่ (DeliveryMap) จึงจำผลไว้และถามใหม่เฉพาะตอนไรเดอร์ออกนอกเส้นทาง (useRoadRoute)
 * เปลี่ยนผู้ให้บริการ (API แบบ OSRM) หรือปิดได้ที่ env NEXT_PUBLIC_ROUTING_URL ใน Vercel ("off" = ปิด)
 */
const ENDPOINT = process.env.NEXT_PUBLIC_ROUTING_URL || "https://routing.openstreetmap.de/routed-car/route/v1/driving";
const TIMEOUT_MS = 10_000;

const known = new Map<string, Road>();
const waitForTurn = createRequestQueue();

const coordinate = (p: LatLng) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`;

/** null = หาไม่ได้ (ปิดอยู่ / บริการล่ม / ไม่มีถนนเชื่อม) */
export async function fetchRoad(from: LatLng, to: LatLng): Promise<Road | null> {
  if (ENDPOINT === "off") return null;
  const key = `${coordinate(from)};${coordinate(to)}`;
  const cached = known.get(key);
  if (cached) return cached;
  try {
    await waitForTurn();
    const res = await fetch(`${ENDPOINT}/${key}?overview=full&geometries=geojson`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data: { routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] } =
      await res.json();
    const best = data.routes?.[0];
    if (!best || best.geometry.coordinates.length < 2) return null;
    const road: Road = {
      // GeoJSON เป็น [lng, lat] · ต่อปลายให้ถึงหน้าร้าน/หน้าบ้านจริง (OSRM จบที่ถนนใกล้สุด)
      path: [[from.lat, from.lng], ...best.geometry.coordinates.map(([lng, lat]): [number, number] => [lat, lng]), [to.lat, to.lng]],
      meters: best.distance,
      seconds: best.duration,
    };
    known.set(key, road);
    return road;
  } catch {
    return null;
  }
}

/** ไรเดอร์ห่างจากเส้นเกินนี้ (เมตร) = ใช้ทางอื่นแล้ว ต้องหาเส้นใหม่จากจุดที่อยู่ */
export const OFF_ROUTE_M = 200;

const METERS_PER_DEGREE = 111_320;

/** ระยะบนระนาบ (เมตร) — ระยะระดับเมืองคลาดเคลื่อนน้อยมาก */
const offset = ([lat, lng]: [number, number], [lat0, lng0]: [number, number]) => ({
  x: (lng - lng0) * METERS_PER_DEGREE * Math.cos((lat0 * Math.PI) / 180),
  y: (lat - lat0) * METERS_PER_DEGREE,
});

export const lengthOf = (path: Path) =>
  path.slice(1).reduce((sum, p, i) => {
    const { x, y } = offset(p, path[i]);
    return sum + Math.hypot(x, y);
  }, 0);

/** จุดบนเส้นทางที่ใกล้ไรเดอร์ที่สุด → เส้นที่เหลือข้างหน้า และไรเดอร์อยู่ห่างจากเส้นเท่าไร (เมตร) */
export function progressOn(path: Path, rider: LatLng): { ahead: Path; offBy: number } {
  const here: [number, number] = [rider.lat, rider.lng];
  let best = { offBy: Infinity, index: 0, at: path[0] };
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const segment = offset(b, a);
    const toRider = offset(here, a);
    const squared = segment.x ** 2 + segment.y ** 2;
    const ratio = squared === 0 ? 0 : Math.min(1, Math.max(0, (toRider.x * segment.x + toRider.y * segment.y) / squared));
    const offBy = Math.hypot(toRider.x - segment.x * ratio, toRider.y - segment.y * ratio);
    // เท่ากันใช้ช่วงหลัง — ไม่ย้อนกลับไปนับทางที่ผ่านมาแล้ว
    if (offBy <= best.offBy)
      best = { offBy, index: i, at: [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio] };
  }
  return { ahead: [best.at, ...path.slice(best.index)], offBy: best.offBy };
}
