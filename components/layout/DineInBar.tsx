"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import BuffetTimerChip from "@/components/dinein/BuffetTimerChip";
import { useBuffetTimer } from "@/lib/diningSession";
import { DINE_KEYS } from "@/lib/dineIn";
import { useOrderMode, useStoredValue } from "@/lib/useOrderMode";
import { t } from "@/lib/i18n";

/**
 * ป้ายโต๊ะระหว่างทานที่ร้าน (จอคอมลอยมุมขวาบน มือถือ/iPad อยู่บนสุดของหน้า) — บอกโต๊ะ สาขา และเวลาบุฟเฟต์ (แสดงอย่างเดียว กดไม่ได้)
 * และปุ่มไปหน้าเช็กบิล
 *
 * ซ่อนในหน้าเช็กบิล (/dine-in/bill มีโต๊ะและเวลาบนหัวหน้าเอง) และหน้า admin
 */
export default function DineInBar() {
  const pathname = usePathname() ?? "";
  const isDineIn = useOrderMode() === "dinein";
  const tableNo = useStoredValue(DINE_KEYS.table);
  const branchName = useStoredValue(DINE_KEYS.branchName);
  const isBuffet = useStoredValue(DINE_KEYS.type) === "buffet";
  const hidden = !isDineIn || !tableNo || pathname.startsWith("/admin") || pathname.startsWith("/dine-in/bill");
  const timer = useBuffetTimer(!hidden && isBuffet, tableNo);

  if (hidden) return null;

  return (
    // มือถือ/iPad: แถบอยู่บนสุดของหน้าในแนวปกติ (ไม่ลอยทับหัวข้อ) · จอคอม: ลอยมุมขวาบนใต้แถบบน
    <div className="flex flex-col items-end gap-1.5 px-4 pt-3 font-body sm:px-6 xl:fixed xl:top-[72px] xl:right-10 xl:z-50 xl:px-0 xl:pt-0">
      {timer && <BuffetTimerChip timer={timer} tone="light" />}
      <span className="flex gap-2">
        <span className="flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-cream shadow-lg">
          <span className="rounded-full bg-apricot px-2 py-0.5 text-ink">{t("โต๊ะ")} {tableNo}</span>
          <span className="max-w-[40vw] truncate xl:max-w-[220px]">{branchName || t("สั่งอาหาร")}</span>
        </span>
        <Link
          href="/dine-in/bill"
          className="flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink shadow-lg transition-colors hover:border-brick hover:text-brick"
        >
          {t("เช็กบิล")}
        </Link>
      </span>
    </div>
  );
}
