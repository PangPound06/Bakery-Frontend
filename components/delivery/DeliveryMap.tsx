"use client";

import { useEffect, useRef } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLng } from "@/lib/delivery";
import type { Path } from "@/lib/delivery/road";
import type { RoadRoute } from "@/lib/delivery/useRoadRoute";
import { MapDragLock } from "@/components/delivery/MapTouchLock";
import { t } from "@/lib/i18n";

/** หมุดวงกลมสีตาม token (Tailwind สแกนคลาสในสตริงนี้ได้) — ไม่ต้องโหลดรูปหมุดจากภายนอก */
const pin = (className: string, label: string) =>
  L.divIcon({
    className: "",
    html: `<span class="flex size-9 items-center justify-center rounded-full border-[3px] border-white text-base shadow-lg ${className}">${label}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });

const ICONS = {
  shop: pin("bg-ink text-cream", "🏪"),
  home: pin("bg-brick text-white", "🏠"),
  rider: pin("bg-success text-white", "🛵"),
};

/**
 * เส้นทางสามชั้นแบบแอปนำทาง: ขอบขาวรองพื้น → ทั้งเส้นสีจาง → ช่วงที่เหลือสีเข้ม
 * สีจาก token (คลาส CSS ชนะสีที่ Leaflet ใส่เป็น attribute) — className ต้องเป็น prop ของ Polyline ตรงๆ ไม่ใช่ใน pathOptions
 */
const CASING = { weight: 10, opacity: 0.95 };
const FULL = { weight: 6, opacity: 0.35 };
const AHEAD = { weight: 6, opacity: 1 };
/** ยังไม่มีเส้นทางบนถนน — เส้นประ ให้รู้ว่าไม่ใช่ทางที่ต้องวิ่งจริง */
const APPROXIMATE = { weight: 4, opacity: 0.7, dashArray: "4 10" };

/** เครดิตตามเงื่อนไขของ OpenStreetMap และ FOSSGIS (ผู้ให้บริการเส้นทาง lib/delivery/road.ts) */
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · <a href="https://routing.openstreetmap.de/">OSRM/FOSSGIS</a> · <a href="https://www.openstreetmap.org/fixthemap">Fix the map</a>';

/** ซูมให้เห็นทุกจุดตอนเปิด และอีกครั้งตอนได้เส้นทาง — หลังจากนั้นผู้ใช้เลื่อน/ซูมเองได้โดยแผนที่ไม่เด้งกลับ */
function FitOnce({ points, route }: { points: LatLng[]; route: Path | null }) {
  const map = useMap();
  const done = useRef<"nothing" | "points" | "route">("nothing");
  useEffect(() => {
    const stage = route ? "route" : "points";
    if (points.length === 0 || done.current === "route" || done.current === stage) return;
    done.current = stage;
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 16);
    else map.fitBounds([...points.map((p): [number, number] => [p.lat, p.lng]), ...(route ?? [])], { padding: [40, 40] });
  }, [map, points, route]);
  return null;
}

/** แผนที่ติดตาม: ร้าน → (ไรเดอร์) → บ้านลูกค้า พร้อมเส้นทาง */
export default function DeliveryMap({
  origin,
  destination,
  rider,
  route,
  dragLocked = false,
  wheelZoom = true,
}: {
  origin: LatLng | null;
  destination: LatLng | null;
  rider: LatLng | null;
  /** จาก useRoadRoute */
  route: Pick<RoadRoute, "full" | "ahead" | "approximate">;
  /** ปิดการลากแผนที่ (จอสัมผัส — ดู MapTouchLock) */
  dragLocked?: boolean;
  /** ล้อเมาส์ซูมแผนที่ — ปิดในหน้าลูกค้า (เลื่อนหน้าผ่านแผนที่ได้ ใช้ปุ่ม +/- ซูมแทน) */
  wheelZoom?: boolean;
}) {
  const points = [origin, destination, rider].filter((p): p is LatLng => p !== null);
  const center = points[0] ?? { lat: 13.7563, lng: 100.5018 };

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={14}
      scrollWheelZoom={wheelZoom}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        attribution={ATTRIBUTION}
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitOnce points={points} route={route.full} />
      <MapDragLock locked={dragLocked} />
      {route.full && route.approximate && (
        <Polyline positions={route.full} className="stroke-brick" pathOptions={APPROXIMATE} />
      )}
      {route.full && !route.approximate && (
        <>
          <Polyline positions={route.full} className="stroke-white" pathOptions={CASING} />
          {route.ahead && <Polyline positions={route.ahead} className="stroke-white" pathOptions={CASING} />}
          <Polyline positions={route.full} className="stroke-brick" pathOptions={FULL} />
          {route.ahead && <Polyline positions={route.ahead} className="stroke-brick" pathOptions={AHEAD} />}
        </>
      )}
      {origin && (
        <Marker position={[origin.lat, origin.lng]} icon={ICONS.shop}>
          <Tooltip>{t("ร้าน")}</Tooltip>
        </Marker>
      )}
      {destination && (
        <Marker position={[destination.lat, destination.lng]} icon={ICONS.home}>
          <Tooltip>{t("ปลายทาง")}</Tooltip>
        </Marker>
      )}
      {rider && (
        <Marker position={[rider.lat, rider.lng]} icon={ICONS.rider} zIndexOffset={1000}>
          <Tooltip>{t("ไรเดอร์")}</Tooltip>
        </Marker>
      )}
    </MapContainer>
  );
}
