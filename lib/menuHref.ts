"use client";

import { DESKTOP_QUERY, isDesktopScreen, useMediaQuery } from "./useMediaQuery";

/**
 * ปลายทางของปุ่ม/ลิงก์ "ไปเมนู" — BUSINESS_RULES.md ข้อ 7
 * จอคอม (xl) ไม่ใช้หน้า /menu เลือกเมนูจากหมวดบนหน้าแรก → "/" เสมอ · มือถือ/iPad → /menu
 */
export const MENU_PATH = "/menu";
export const DESKTOP_MENU_PATH = "/";

/** ใช้ตอน render */
export function useMenuHref(): string {
  return useMediaQuery(DESKTOP_QUERY) ? DESKTOP_MENU_PATH : MENU_PATH;
}

/** ใช้ในตัวจัดการ event / effect */
export const menuHrefNow = (): string => (isDesktopScreen() ? DESKTOP_MENU_PATH : MENU_PATH);
