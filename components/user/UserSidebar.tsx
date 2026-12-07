"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ds";
import { t } from "@/lib/i18n";

const LINKS = [
  { href: "/user/profile", icon: "👤", label: "ข้อมูลส่วนตัว" },
  { href: "/user/orders", icon: "📋", label: "รายการสั่งซื้อ" },
  { href: "/user/notifications", icon: "🔔", label: "การแจ้งเตือน" },
  { href: "/user/search-order", icon: "🔍", label: "ค้นหาคำสั่งซื้อ" },
  { href: "/user/reservations", icon: "📅", label: "การจองคิว" },
  { href: "/user/favorites", icon: "❤️", label: "รายการโปรด" },
  { href: "/user/settings", icon: "⚙️", label: "ตั้งค่า" },
] as const;

/** จำนวนเมนู — ให้โครงร่างตอนโหลด (UserPageSkeleton) มีแถวเท่ากับของจริง */
export const USER_SIDEBAR_ITEMS = LINKS.length;

/**
 * เมนูข้างของหน้าบัญชี (/user/*) — แสดงตั้งแต่ iPad ขึ้นไป (md) ในคอลัมน์ซ้าย 1 ใน 4
 * ไฮไลต์หน้าปัจจุบันจาก URL เอง — ทุกหน้าใช้ตัวนี้ตัวเดียว ไม่ต้องเขียนเมนูซ้ำ
 */
export default function UserSidebar() {
  const pathname = usePathname() ?? "";
  return (
    <div className="hidden md:col-span-1 md:block">
      <nav aria-label={t("เมนูบัญชี")} className="space-y-2 rounded-2xl bg-white p-4 shadow-lg">
        {LINKS.map((link) => {
          const active = pathname === link.href || pathname.startsWith(link.href + "/");
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-body",
                active ? "bg-warn-soft font-medium" : "hover:bg-sand",
              )}
            >
              <span aria-hidden="true">{link.icon}</span> {t(link.label)}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
