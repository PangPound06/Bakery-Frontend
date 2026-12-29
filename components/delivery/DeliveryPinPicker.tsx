"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Button, Skeleton } from "@/components/ds";
import { formatDistance, type LatLng } from "@/lib/delivery";
import { MapLockToggle, useMapTouchLock } from "@/components/delivery/MapTouchLock";
import { t } from "@/lib/i18n";

/** แผนที่คลิก/ลากหมุด (ตัวเดียวกับหน้าตั้งพิกัดสาขา) — Leaflet ใช้ได้เฉพาะฝั่งเบราว์เซอร์ */
const PinMap = dynamic(() => import("@/components/ui/BranchLocationPicker"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

type GeoState = "idle" | "locating" | "denied";

interface Props {
  value: LatLng | null;
  /** fromCurrentLocation = มาจากปุ่ม "ใช้ตำแหน่งปัจจุบัน" (ไม่ใช่แตะ/ลากหมุดเอง) */
  onChange: (p: LatLng, fromCurrentLocation: boolean) => void;
}

/** GPS คลาดเคลื่อนเกินนี้ (เมตร) ต้องเตือนให้ตรวจหมุด — คอมพิวเตอร์มักไม่มี GPS จริง */
const POOR_ACCURACY_M = 200;

/**
 * ปักหมุดตำแหน่งจัดส่ง (หน้าชำระเงิน แบบจัดส่ง) — ใช้กับระบบติดตามการจัดส่ง
 * กด "ใช้ตำแหน่งปัจจุบัน" ได้ หรือแตะ/ลากหมุดบนแผนที่เอง
 */
export default function DeliveryPinPicker({ value, onChange }: Props) {
  const [geo, setGeo] = useState<GeoState>("idle");
  /** ความคลาดเคลื่อน (เมตร) เฉพาะตอนที่มากจนต้องเตือน */
  const [offBy, setOffBy] = useState<number | null>(null);
  const lock = useMapTouchLock();

  const useCurrent = () => {
    if (!("geolocation" in navigator)) return setGeo("denied");
    setGeo("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude }, true);
        setOffBy(pos.coords.accuracy > POOR_ACCURACY_M ? pos.coords.accuracy : null);
        setGeo("idle");
      },
      () => setGeo("denied"),
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  };

  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-1 p-0 text-sm text-muted">
        {t("ปักหมุดตำแหน่งจัดส่ง")} <span className="text-error">*</span>
      </legend>
      <div className="h-[240px] short:h-[180px] overflow-hidden rounded-2xl border border-line">
        <PinMap
          lat={value?.lat ?? null}
          lng={value?.lng ?? null}
          onChange={(lat, lng) => {
            setOffBy(null);
            onChange({ lat, lng }, false);
          }}
          dragLocked={lock.locked}
          wheelZoom={false}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" onClick={useCurrent} loading={geo === "locating"}>
          {t("📍 ใช้ตำแหน่งปัจจุบัน")}
        </Button>
        <MapLockToggle lock={lock} />
        <p className="m-0 text-[13px] text-muted">
          {geo === "denied"
            ? t("เปิดตำแหน่งไม่ได้ — แตะบนแผนที่เพื่อปักหมุดเองได้")
            : offBy !== null
              ? t("ตำแหน่งอาจคลาดเคลื่อนประมาณ {distance} — ตรวจหมุดและลากให้ตรงก่อน", { distance: formatDistance(offBy) })
              : value
                ? t("ลากหมุดเพื่อปรับให้ตรงหน้าบ้านได้")
                : t("แตะบนแผนที่เพื่อปักหมุด")}
          {lock.locked && t(" · กด “เลื่อนแผนที่” ถ้าต้องการลากแผนที่")}
        </p>
      </div>
    </fieldset>
  );
}
