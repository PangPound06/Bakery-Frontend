"use client";

import { useSyncExternalStore } from "react";

/**
 * true เมื่อจอตรงกับ media query — อัปเดตเองเมื่อหมุนจอ/ปรับขนาดหน้าต่าง
 *
 * ฝั่ง server ได้ false เสมอ (หน้าที่ใช้ hook นี้แสดงตัวโหลดก่อนอยู่แล้ว)
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** จอคอม (Tailwind xl = 1280px ขึ้นไป) — ใช้แถบบนแบบเว็บ ส่วนจอเล็กกว่าใช้หน้าตาแบบแอป */
export const DESKTOP_QUERY = "(min-width: 1280px)";

/** ตอนนี้เป็นจอคอมไหม — ใช้ในตัวจัดการ event / effect (ไม่ใช่ตอน render) */
export const isDesktopScreen = () => window.matchMedia(DESKTOP_QUERY).matches;
