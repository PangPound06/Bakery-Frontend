/**
 * สองภาษา (ไทย / อังกฤษ) — เขียนเอง ไม่ใช้ library
 *
 * วิธีใช้: ข้อความในโค้ดเขียนเป็นภาษาไทยตามเดิม แล้วครอบด้วย t()
 *   t("ตะกร้า")                         → "Cart" เมื่อเลือกภาษาอังกฤษ
 *   t("{n} ชิ้น", { n: 3 })             → "3 items" — ค่าที่เปลี่ยนได้ใส่เป็น {ชื่อ}
 * คำแปลอยู่ใน ./en.ts (ใช้ข้อความไทยเป็นกุญแจ) — ไม่มีคำแปลจะแสดงภาษาไทยแทน
 *
 * ภาษาที่ใช้อยู่ตั้งโดย LanguageProvider เท่านั้น และเมื่อเปลี่ยนภาษา Provider จะวาดหน้าใหม่ทั้งหน้า
 * t() จึงเป็นฟังก์ชันธรรมดา ใช้ได้ทั้งใน component และในไฟล์ lib
 *
 * ห้ามใช้ t() กับข้อความที่ส่งให้ server หรือใช้เทียบค่า (เช่น selectedOption ของเค้ก — BUSINESS_RULES.md ข้อ 4)
 * และค่าที่คำนวณตอนโหลดไฟล์ (ค่าคงที่ระดับ module) ต้องครอบ t() ตอนแสดงผล ไม่ใช่ตอนประกาศ
 */
import { EN } from "./en";

export type Lang = "th" | "en";

/** ค่าที่เก็บใน localStorage และ event ที่ยิงเมื่อผู้ใช้เปลี่ยนภาษา */
export const LANG_KEY = "lang";
export const LANG_CHANGED = "langChanged";

let active: Lang = "th";

/** เรียกจาก LanguageProvider เท่านั้น */
export const setActiveLang = (lang: Lang) => {
  active = lang;
};

export const currentLang = (): Lang => active;

/** ภาษาที่ผู้ใช้เลือกไว้ในเครื่องนี้ (ยังไม่เคยเลือก = ไทย) */
export const readSavedLang = (): Lang => (localStorage.getItem(LANG_KEY) === "en" ? "en" : "th");

export const saveLang = (lang: Lang) => {
  localStorage.setItem(LANG_KEY, lang);
  window.dispatchEvent(new Event(LANG_CHANGED));
};

type Vars = Record<string, string | number>;

export function t(thai: string, vars?: Vars): string {
  const text = active === "en" ? (EN[thai] ?? thai) : thai;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

/**
 * คำไทยเดียวกันที่แปลต่างกันตามบริบท — ภาษาไทยแสดงคำเดิม ภาษาอังกฤษใช้กุญแจ "บริบท|คำ" ใน en.ts
 * เช่น tIn("หน่วย", "ออเดอร์") → "cakes" (หน่วยของเค้กปอนด์) ขณะที่ t("ออเดอร์") → "Orders"
 */
export const tIn = (context: string, thai: string): string =>
  active === "en" ? (EN[`${context}|${thai}`] ?? EN[thai] ?? thai) : thai;

/** locale สำหรับวันที่/เวลา: ไทยใช้ปี พ.ศ. · อังกฤษใช้ ค.ศ. แบบวัน/เดือน/ปี */
export const dateLocale = (): string => (active === "en" ? "en-GB" : "th-TH");
