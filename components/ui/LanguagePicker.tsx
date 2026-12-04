"use client";

import { ChoiceCard } from "@/components/ds";
import { currentLang, saveLang, t, type Lang } from "@/lib/i18n";

/** ชื่อของแต่ละภาษาเขียนเป็นภาษานั้นเอง — อ่านออกเสมอไม่ว่าตอนนี้หน้าเว็บเป็นภาษาอะไร */
const OPTIONS: { value: Lang; title: string; description: string }[] = [
  { value: "th", title: "ภาษาไทย", description: "Thai" },
  { value: "en", title: "English", description: "อังกฤษ" },
];

/**
 * เลือกภาษาของหน้าเว็บ (หน้าตั้งค่า) — จำไว้ในเครื่องนี้ เปลี่ยนแล้วทั้งหน้าเปลี่ยนทันที
 * ชื่อสินค้าและคำอธิบายจากร้านแสดงตามที่ร้านกรอกไว้
 */
export default function LanguagePicker() {
  const lang = currentLang();
  return (
    <section className="bg-white rounded-2xl shadow-lg p-6" aria-labelledby="language-title">
      <h2 id="language-title" className="text-xl font-bold text-ink mb-1">
        🌐 {t("ภาษา")}
      </h2>
      <p className="m-0 mb-4 text-sm text-muted">{t("ชื่อเมนูและรายละเอียดสินค้าแสดงตามที่ร้านกรอกไว้")}</p>
      <div role="radiogroup" aria-label={t("ภาษา")} className="grid gap-2 sm:grid-cols-2">
        {OPTIONS.map((option) => (
          <ChoiceCard
            key={option.value}
            checked={lang === option.value}
            onSelect={() => saveLang(option.value)}
            title={option.title}
            description={option.description}
          />
        ))}
      </div>
    </section>
  );
}
