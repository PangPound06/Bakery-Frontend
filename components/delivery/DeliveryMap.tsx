"use client";

import { useEffect, useRef } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLng } from "@/lib/delivery";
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

/** สีเส้นทางจาก token (คลาส CSS ชนะสีที่ Leaflet ใส่เป็น attribute) */
const ROUTE_STYLE = { className: "stroke-brick", weight: 5, opacity: 0.85 };

/** ซูมให้เห็นทุกจุดครั้งแรกครั้งเดียว — หลังจากนั้นผู้ใช้เลื่อน/ซูมเองได้โดยแผนที่ไม่เด้งกลับ */
function FitOnce({ points }: { points: LatLng[] }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current || points.length === 0) return;
    done.current = true;
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 16);
    else map.fitBounds(points.map((p) => [p.lat, p.lng] as [number, number]), { padding: [40, 40] });
  }, [map, points]);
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
  route: [number, number][] | null;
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
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitOnce points={points} />
      <MapDragLock locked={dragLocked} />
      {route && route.length > 1 && <Polyline positions={route} pathOptions={ROUTE_STYLE} />}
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
