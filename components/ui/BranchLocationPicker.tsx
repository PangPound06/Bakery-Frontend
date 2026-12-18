"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapDragLock } from "@/components/delivery/MapTouchLock";

// แก้ marker icon หายเวลา bundle
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })
  ._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function ClickHandler({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

/** หมุดถูกตั้งจากที่อื่น (เช่น "ใช้ตำแหน่งปัจจุบัน") แล้วอยู่นอกจอ → เลื่อนแผนที่ไปหาหมุด */
function FollowPin({ lat, lng }: { lat: number | null; lng: number | null }) {
  const map = useMap();
  useEffect(() => {
    if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) return;
    if (!map.getBounds().contains([lat, lng])) map.setView([lat, lng], Math.max(map.getZoom(), 16));
  }, [lat, lng, map]);
  return null;
}

/**
 * แผนที่สำหรับ "คลิกปักหมุด" เพื่อกำหนดพิกัดสาขา
 *  - คลิกที่ไหนบนแผนที่ → ส่ง lat/lng กลับผ่าน onChange
 *  - ลากหมุดเพื่อปรับตำแหน่งละเอียดได้
 */
export default function BranchLocationPicker({
  lat,
  lng,
  onChange,
  dragLocked = false,
  wheelZoom = true,
}: {
  lat: number | null;
  lng: number | null;
  onChange: (lat: number, lng: number) => void;
  /** ปิดการลากแผนที่ (จอสัมผัส — ดู MapTouchLock) */
  dragLocked?: boolean;
  /** ล้อเมาส์ซูมแผนที่ — ปิดในหน้าลูกค้าที่แผนที่อยู่กลางหน้า (เลื่อนหน้าผ่านแผนที่ได้ ใช้ปุ่ม +/- ซูมแทน) */
  wheelZoom?: boolean;
}) {
  const hasPos =
    typeof lat === "number" &&
    typeof lng === "number" &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng);
  const center: [number, number] = hasPos
    ? [lat as number, lng as number]
    : [13.7563, 100.5018];

  return (
    <MapContainer
      center={center}
      zoom={hasPos ? 16 : 12}
      scrollWheelZoom={wheelZoom}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickHandler onPick={onChange} />
      <MapDragLock locked={dragLocked} />
      <FollowPin lat={hasPos ? (lat as number) : null} lng={hasPos ? (lng as number) : null} />
      {hasPos && (
        <Marker
          position={[lat as number, lng as number]}
          draggable
          eventHandlers={{
            dragend: (e) => {
              const m = e.target.getLatLng();
              onChange(m.lat, m.lng);
            },
          }}
        />
      )}
    </MapContainer>
  );
}