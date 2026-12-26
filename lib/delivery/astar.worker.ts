import { planRoute, roadsQuery, type AstarResult, type OverpassData } from "./astar";
import type { LatLng } from "./index";

/**
 * โหลดถนนแล้วหา A* นอก thread หลัก — ข้อมูลหลายหมื่น node ถ้าทำในหน้าเว็บตรงๆ แผนที่กับปุ่มจะค้าง
 * ตอบ null = โหลดไม่ได้ หรือไปไม่ถึง
 */
export interface AstarRequest {
  endpoint: string;
  from: LatLng;
  to: LatLng;
}

const plan = async ({ endpoint, from, to }: AstarRequest): Promise<AstarResult | null> => {
  const res = await fetch(endpoint, { method: "POST", body: new URLSearchParams({ data: roadsQuery(from, to) }) });
  return res.ok ? planRoute((await res.json()) as OverpassData, from, to) : null;
};

self.onmessage = (event: MessageEvent<AstarRequest>) => {
  plan(event.data)
    .catch(() => null)
    .then((result) => self.postMessage(result));
};
