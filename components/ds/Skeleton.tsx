import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { cx } from "./cx";

/**
 * แท่งโครงร่าง (skeleton) แทนเนื้อหาที่กำลังโหลด — กำหนดขนาด/ทรงผ่าน className
 * กะพริบเบาๆ เฉพาะผู้ใช้ที่ไม่ได้ตั้ง "ลดการเคลื่อนไหว"
 */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("rounded-xl bg-line/80 motion-safe:animate-pulse", className)} />;
}

/**
 * กรอบหน้าจอระหว่างโหลดทั้งหน้า — โปรแกรมอ่านหน้าจอได้ยิน "กำลังโหลด…" ครั้งเดียว ไม่อ่านแท่งโครงร่าง
 * ใช้ role="status" ที่นี่ที่เดียว ส่วนโครงร่างย่อยในหน้าใช้ SkeletonRegion
 */
export function SkeletonScreen({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <SkeletonRegion className={cx("min-h-screen bg-cream font-body", className)}>{children}</SkeletonRegion>
  );
}

/** พื้นที่ย่อยที่กำลังโหลด (เช่น รายการในการ์ด) — ประกาศสถานะให้โปรแกรมอ่านหน้าจอ */
export function SkeletonRegion({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{t("กำลังโหลด…")}</span>
      {children}
    </div>
  );
}
