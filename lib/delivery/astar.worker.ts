import {
  areaAround,
  buildGraph,
  contains,
  planRoute,
  roadsQuery,
  type Area,
  type AstarResult,
  type Graph,
  type OverpassData,
} from "./astar";
import type { LatLng } from "./index";

/**
 * โหลดถนนแล้วหา A* นอก thread หลัก — ข้อมูลหลายหมื่น node ถ้าทำในหน้าเว็บตรงๆ แผนที่กับปุ่มจะค้าง
 * เก็บถนนของพื้นที่ล่าสุดไว้ ไรเดอร์ออกนอกเส้นทางจึงคำนวณใหม่ได้ทันทีไม่ต้องโหลดซ้ำ
 */
export interface AstarRequest {
  endpoint: string;
  from: LatLng;
  to: LatLng;
}

/** จำกี่พื้นที่ (ไรเดอร์ส่งหลายบ้านพร้อมกัน) — มากกว่านี้กินหน่วยความจำมือถือ */
const MAX_AREAS = 3;
let loaded: { area: Area; graph: Graph }[] = [];

const roadsFor = async ({ endpoint, from, to }: AstarRequest): Promise<Graph> => {
  const known = loaded.find(({ area }) => contains(area, from) && contains(area, to));
  if (known) return known.graph;
  const area = areaAround(from, to);
  const res = await fetch(endpoint, { method: "POST", body: new URLSearchParams({ data: roadsQuery(area) }) });
  if (!res.ok) throw new Error(`Overpass ${res.status}`);
  const graph = buildGraph((await res.json()) as OverpassData);
  loaded = [{ area, graph }, ...loaded].slice(0, MAX_AREAS);
  return graph;
};

/** ตอบ null = โหลดไม่ได้ หรือไปไม่ถึง */
self.onmessage = async ({ data }: MessageEvent<AstarRequest>) => {
  let result: AstarResult | null = null;
  try {
    result = planRoute(await roadsFor(data), data.from, data.to);
  } catch {
    /* ผู้เรียกจะลองใหม่เอง */
  }
  self.postMessage(result);
};
