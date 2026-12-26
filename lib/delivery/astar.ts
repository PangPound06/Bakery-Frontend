import type { LatLng } from "./index";
import type { Path } from "./road";

/**
 * A* บนกราฟถนนจาก OpenStreetMap — คู่กับ AStarRouter.java / RoadGraph.java / OverpassClient.java ของ backend
 * (แก้ที่ไหนต้องแก้ทั้งคู่) ใช้ในเครื่องไรเดอร์ตอน server ดึงข้อมูลถนนไม่ได้ · ทำงานใน astar.worker.ts
 *
 * f(n) = g(n) + h(n)
 *   g(n) = ระยะทางจริงตามถนนจากจุดเริ่มถึง n
 *   h(n) = ระยะเส้นตรง (haversine) จาก n ถึงปลายทาง — ไม่มีวันมากกว่าระยะจริง จึงได้เส้นทางสั้นที่สุดของถนนที่โหลดมาเสมอ
 */

export interface AstarResult {
  /** ร้าน (หรือไรเดอร์) → จุดบนถนน → บ้านลูกค้า */
  path: Path;
  /** ระยะตามถนน (ไม่รวมช่วงต่อจากถนนเข้าร้าน/บ้าน) */
  meters: number;
  /** จำนวน node ที่ถูกเปิดดู — ใช้เทียบประสิทธิภาพในรายงาน */
  expanded: number;
}

type OsmElement =
  | { type: "node"; id: number; lat: number; lon: number }
  | { type: "way"; id: number; nodes: number[]; tags?: { oneway?: string } };

export interface OverpassData {
  elements: OsmElement[];
}

interface Edge {
  to: number;
  meters: number;
}

export interface Graph {
  points: [number, number][];
  edges: Edge[][];
}

/** ถนนสายหลักที่เชื่อมระหว่างย่าน (ไม่มีทางด่วน — ไรเดอร์ใช้มอเตอร์ไซค์) */
const MAIN_ROADS = "trunk|primary|secondary|tertiary|trunk_link|primary_link|secondary_link|tertiary_link";
/** ถนนทุกเส้นที่มอเตอร์ไซค์วิ่งได้ (ไม่เอาทางเดินเท้า/ทางจักรยาน) */
const ALL_ROADS = `${MAIN_ROADS}|unclassified|residential|living_street|service`;
/** ตัดถนนที่ติดป้ายห้ามมอเตอร์ไซค์ (เช่น ช่องทางหลักวิภาวดีฯ, สะพานพระราม 8) */
const MOTORCYCLE_ALLOWED = '["motorcycle"!="no"]["motorroad"!="yes"]';

/** ระยะเส้นตรงไกลสุดที่คำนวณ — เท่ากับระยะที่ร้านรับส่ง (BUSINESS_RULES.md ข้อ 11) */
export const MAX_ASTAR_METERS = 35_000;
/**
 * ไม่เกินนี้โหลดถนนทุกเส้น ได้เส้นทางสั้นที่สุดจริง (เท่ากับ RoutePlanner ของ backend)
 * ไกลกว่านี้โหลดทุกเส้นเฉพาะรัศมี DETAIL_RADIUS_M รอบจุดเริ่มกับปลายทาง ช่วงกลางใช้แค่ถนนสายหลัก
 * — ข้อมูลเล็กพอสำหรับมือถือ แลกกับที่อาจพลาดทางลัดเล็กๆ กลางทาง
 */
const ALL_ROADS_METERS = 15_000;
const DETAIL_RADIUS_M = 3_000;
/** ขอบเผื่อรอบสองจุด อย่างน้อย 1 กม. หรือตามสัดส่วนของระยะตรง — เผื่อเส้นทางที่ต้องอ้อม */
const MIN_MARGIN_METERS = 1_000;
const MARGIN_RATIO = 0.3;
const LONG_MARGIN_RATIO = 0.15;
const EARTH_RADIUS_M = 6_371_000;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** ระยะทางเส้นตรงบนผิวโลก (haversine) หน่วยเมตร */
export function haversine([lat1, lng1]: [number, number], [lat2, lng2]: [number, number]): number {
  const a =
    Math.sin(radians(lat2 - lat1) / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(radians(lng2 - lng1) / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** พื้นที่ถนนที่โหลดมา: กรอบ (องศา) + จุดที่มีถนนครบทุกเส้นรอบๆ */
export interface Area {
  south: number;
  west: number;
  north: number;
  east: number;
  /** null = ทั้งกรอบมีถนนครบทุกเส้น */
  detailedAround: LatLng[] | null;
}

/** กรอบที่ครอบสองจุด + ขอบเผื่อทุกด้าน */
export function areaAround(from: LatLng, to: LatLng): Area {
  const straight = haversine([from.lat, from.lng], [to.lat, to.lng]);
  const far = straight > ALL_ROADS_METERS;
  const margin = Math.max(MIN_MARGIN_METERS, straight * (far ? LONG_MARGIN_RATIO : MARGIN_RATIO));
  const dLat = margin / 111_320;
  const dLng = margin / (111_320 * Math.cos(radians((from.lat + to.lat) / 2)));
  return {
    south: Math.min(from.lat, to.lat) - dLat,
    west: Math.min(from.lng, to.lng) - dLng,
    north: Math.max(from.lat, to.lat) + dLat,
    east: Math.max(from.lng, to.lng) + dLng,
    detailedAround: far ? [from, to] : null,
  };
}

/** จุดนี้มีถนนครบทุกเส้นรอบๆ ไหม — เริ่มหรือจบเส้นทางที่จุดนี้ได้โดยไม่ต้องโหลดใหม่ */
export const covers = ({ south, west, north, east, detailedAround }: Area, { lat, lng }: LatLng) =>
  lat >= south &&
  lat <= north &&
  lng >= west &&
  lng <= east &&
  (detailedAround?.some((p) => haversine([p.lat, p.lng], [lat, lng]) <= DETAIL_RADIUS_M) ?? true);

/** คำสั่ง Overpass: ถนนในพื้นที่ (node ส่งมาแค่พิกัด ไม่เอาแท็ก — ข้อมูลเล็กลง) */
export function roadsQuery({ south, west, north, east, detailedAround }: Area): string {
  const degrees = (...values: number[]) => values.map((n) => n.toFixed(6)).join(",");
  const ways = (types: string, where: string) => `way["highway"~"^(${types})$"]${MOTORCYCLE_ALLOWED}(${where});`;
  const box = degrees(south, west, north, east);
  const roads = detailedAround
    ? [
        ways(MAIN_ROADS, box),
        ...detailedAround.map(({ lat, lng }) => ways(ALL_ROADS, `around:${DETAIL_RADIUS_M},${degrees(lat, lng)}`)),
      ]
    : [ways(ALL_ROADS, box)];
  return `[out:json][timeout:60];(${roads.join("")});out body;>;out skel qt;`;
}

export function buildGraph({ elements }: OverpassData): Graph {
  const graph: Graph = { points: [], edges: [] };
  const indexOf = new Map<number, number>();
  for (const el of elements) {
    if (el.type !== "node" || indexOf.has(el.id)) continue;
    indexOf.set(el.id, graph.points.length);
    graph.points.push([el.lat, el.lon]);
    graph.edges.push([]);
  }
  for (const el of elements) {
    if (el.type !== "way") continue;
    const oneway = el.tags?.oneway ?? ""; // ไม่มีแท็ก = วิ่งได้สองทาง
    const forward = oneway !== "-1";
    const backward = !["yes", "true", "1"].includes(oneway);
    for (let i = 1; i < el.nodes.length; i++) {
      const a = indexOf.get(el.nodes[i - 1]);
      const b = indexOf.get(el.nodes[i]);
      if (a === undefined || b === undefined || a === b) continue;
      const meters = haversine(graph.points[a], graph.points[b]);
      if (forward) graph.edges[a].push({ to: b, meters });
      if (backward) graph.edges[b].push({ to: a, meters });
    }
  }
  return graph;
}

/** node ที่อยู่บนถนน (มีทางออก) ใกล้จุดนี้ที่สุด — -1 ถ้ากราฟว่าง */
export function nearest({ points, edges }: Graph, { lat, lng }: LatLng): number {
  let best = -1;
  let bestMeters = Infinity;
  points.forEach((point, i) => {
    if (edges[i].length === 0) return;
    const meters = haversine(point, [lat, lng]);
    if (meters < bestMeters) {
      bestMeters = meters;
      best = i;
    }
  });
  return best;
}

/** binary heap: หยิบ node ที่ f น้อยที่สุดก่อน */
class OpenSet {
  private items: { node: number; f: number }[] = [];

  get size() {
    return this.items.length;
  }

  push(node: number, f: number) {
    const { items } = this;
    let i = items.push({ node, f }) - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent].f <= items[i].f) break;
      [items[parent], items[i]] = [items[i], items[parent]];
      i = parent;
    }
  }

  pop(): number {
    const { items } = this;
    const top = items[0];
    const last = items.pop()!;
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let least = i;
        if (left < items.length && items[left].f < items[least].f) least = left;
        if (right < items.length && items[right].f < items[least].f) least = right;
        if (least === i) break;
        [items[least], items[i]] = [items[i], items[least]];
        i = least;
      }
    }
    return top.node;
  }
}

/** null = ไปไม่ถึง (ถนนไม่เชื่อมกัน) */
export function route({ points, edges }: Graph, start: number, goal: number): AstarResult | null {
  if (start < 0 || goal < 0) return null;
  const target = points[goal];
  const g = new Float64Array(points.length).fill(Infinity);
  const cameFrom = new Int32Array(points.length).fill(-1);
  const closed = new Uint8Array(points.length);
  const open = new OpenSet();
  g[start] = 0;
  open.push(start, haversine(points[start], target));
  let expanded = 0;

  while (open.size > 0) {
    const current = open.pop();
    if (closed[current]) continue; // รายการเก่าที่ถูกแทนด้วยระยะที่สั้นกว่าแล้ว
    if (current === goal) {
      const path: Path = [];
      for (let at = goal; at !== -1; at = cameFrom[at]) path.push(points[at]);
      return { path: path.reverse(), meters: g[goal], expanded };
    }
    closed[current] = 1;
    expanded++;
    for (const { to, meters } of edges[current]) {
      const tentative = g[current] + meters;
      if (closed[to] || tentative >= g[to]) continue;
      g[to] = tentative;
      cameFrom[to] = current;
      open.push(to, tentative + haversine(points[to], target));
    }
  }
  return null;
}

/** เส้นทางครบตั้งแต่จุดเริ่มถึงหน้าบ้าน (A* เริ่ม/จบที่ถนนใกล้สุด — ต่อปลายให้) */
export function planRoute(graph: Graph, from: LatLng, to: LatLng): AstarResult | null {
  const found = route(graph, nearest(graph, from), nearest(graph, to));
  return found && { ...found, path: [[from.lat, from.lng], ...found.path, [to.lat, to.lng]] };
}
