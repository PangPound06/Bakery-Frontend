"use client";

import { usePathname } from "next/navigation";
import { Fragment, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { LANG_CHANGED, readSavedLang, setActiveLang, type Lang } from "@/lib/i18n";

const subscribe = (onChange: () => void) => {
  window.addEventListener(LANG_CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(LANG_CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
};

/**
 * ตั้งภาษาของทั้งหน้า (ไทย / อังกฤษ) ตามที่ผู้ใช้เลือกในหน้าตั้งค่า
 *
 * - ตอน hydrate ใช้ภาษาไทยเหมือน HTML จาก server แล้วค่อยสลับ — ไม่ให้ hydrate ไม่ตรงกัน
 * - เปลี่ยนภาษา = วาดหน้าใหม่ทั้งหมด (key) ทุก t() จึงได้ภาษาใหม่พร้อมกัน
 * - หลังร้าน (/admin) เป็นภาษาไทยเสมอ
 */
export default function LanguageProvider({ children }: { children: ReactNode }) {
  const saved = useSyncExternalStore<Lang>(subscribe, readSavedLang, () => "th");
  const pathname = usePathname() ?? "";
  const lang: Lang = pathname.startsWith("/admin") ? "th" : saved;

  // ต้องตั้งก่อนลูกถูกวาด — ค่าได้จาก store เดียวกันทุกครั้ง จึงวาดซ้ำได้ผลเหมือนเดิม
  setActiveLang(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <Fragment key={lang}>{children}</Fragment>;
}
