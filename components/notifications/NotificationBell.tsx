"use client";

import Link from "next/link";
import { cx } from "@/components/ds";
import NavIcon from "@/components/layout/NavIcon";
import { useNotifications } from "@/lib/notifications";
import { useLoggedIn } from "@/lib/useStoredUser";
import { t } from "@/lib/i18n";

/** ตัวเลขบนกระดิ่งไม่เกินนี้ (เกิน = "9+") ไม่ให้ป้ายกว้างจนล้น */
const BADGE_MAX = 9;

/** ปุ่มกระดิ่ง → หน้าการแจ้งเตือน พร้อมจำนวนที่ยังไม่อ่าน — ไม่แสดงถ้ายังไม่ login */
export default function NotificationBell({ className }: { className?: string }) {
  const loggedIn = useLoggedIn();
  if (!loggedIn) return null;
  return <Bell className={className} />;
}

function Bell({ className }: { className?: string }) {
  const { unread } = useNotifications();
  const label = unread > 0 ? t("การแจ้งเตือน ({unread} รายการใหม่)", { unread }) : t("การแจ้งเตือน");

  return (
    <Link
      href="/user/notifications"
      aria-label={label}
      title={label}
      className={cx(
        "relative flex size-11 flex-none items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick",
        className,
      )}
    >
      <NavIcon name="bell" size={22} />
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brick px-1 text-[11px] font-bold text-white ring-2 ring-cream"
        >
          {unread > BADGE_MAX ? `${BADGE_MAX}+` : unread}
        </span>
      )}
    </Link>
  );
}
