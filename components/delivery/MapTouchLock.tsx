"use client";

import { useEffect, useState } from "react";
import { useMap } from "react-leaflet";
import { Button } from "@/components/ds";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { t } from "@/lib/i18n";

/** จอสัมผัส (มือถือ / iPad) — นิ้วเดียวบนแผนที่ควรเลื่อนหน้า ไม่ใช่ลากแผนที่ */
const TOUCH_QUERY = "(pointer: coarse)";

export interface MapTouchLock {
  /** จอสัมผัส — แสดงปุ่มสลับเฉพาะตอนนี้ */
  touch: boolean;
  /** ตอนนี้ลากแผนที่ไม่ได้ (ปัดผ่านแผนที่แล้วหน้าเลื่อนตามปกติ) */
  locked: boolean;
  toggle: () => void;
}

/**
 * ล็อกการลากแผนที่บนจอสัมผัส — กันลูกค้าปัดผ่านแผนที่แล้วหน้าเว็บไม่เลื่อน (เหมือนหน้าค้าง)
 * ตอนล็อก ยังแตะปักหมุด กด +/- และใช้สองนิ้วซูมได้ · กดปุ่ม "เลื่อนแผนที่" เมื่ออยากลาก
 * จอคอม (เมาส์) ไม่ล็อก
 */
export function useMapTouchLock(): MapTouchLock {
  const touch = useMediaQuery(TOUCH_QUERY);
  const [unlocked, setUnlocked] = useState(false);
  return { touch, locked: touch && !unlocked, toggle: () => setUnlocked((u) => !u) };
}

/** วางไว้ใน MapContainer — เปิด/ปิดการลากแผนที่ตาม locked */
export function MapDragLock({ locked }: { locked: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (locked) map.dragging.disable();
    else map.dragging.enable();
  }, [locked, map]);
  return null;
}

/** ปุ่มสลับ ล็อก/เลื่อนแผนที่ — แสดงเฉพาะจอสัมผัส */
export function MapLockToggle({ lock }: { lock: MapTouchLock }) {
  if (!lock.touch) return null;
  return (
    <Button variant="secondary" size="sm" onClick={lock.toggle} aria-pressed={!lock.locked}>
      {lock.locked ? t("✋ เลื่อนแผนที่") : t("🔒 ล็อกแผนที่")}
    </Button>
  );
}
