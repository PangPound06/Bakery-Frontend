"use client";

import { useSyncExternalStore } from "react";

/** แบบการสั่งที่ลูกค้าเลือกล่าสุด (สั่งกลับบ้าน / ทานที่ร้าน) — การจองโต๊ะไม่นับเป็นแบบการสั่ง */
export type OrderChoice = "online" | "dine";

const KEY = "lastOrderChoice";
const CHANGED = "orderChoiceChanged";
const CHOICES: readonly OrderChoice[] = ["online", "dine"];

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
};

const read = (): OrderChoice | null => {
  const v = localStorage.getItem(KEY);
  return CHOICES.includes(v as OrderChoice) ? (v as OrderChoice) : null;
};

/** จำว่าเลือกแบบไหน — หน้าแรกจะแสดงทางลัดเฉพาะแบบที่เหลือ */
export function rememberOrderChoice(choice: OrderChoice) {
  localStorage.setItem(KEY, choice);
  window.dispatchEvent(new Event(CHANGED));
}

/** แบบที่เลือกล่าสุด (null = ยังไม่เคยเลือก / ฝั่ง server) */
export const useOrderChoice = (): OrderChoice | null => useSyncExternalStore(subscribe, read, () => null);
