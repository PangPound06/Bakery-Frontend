"use client";

import Link from "next/link";
import { cx } from "@/components/ds";
import NavIcon from "@/components/layout/NavIcon";
import { describe, markNotificationRead, type AppNotification, type StageTone } from "@/lib/notifications";
import { timeAgo } from "@/lib/notifications/time";
import { t } from "@/lib/i18n";
import StepBar from "./StepBar";

const ICON_TONE: Record<StageTone, string> = {
  progress: "bg-warn-soft text-warn-ink",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
};

const LABEL_TONE: Record<StageTone, string> = {
  progress: "text-ink",
  success: "text-success",
  danger: "text-danger",
};

/** การแจ้งเตือนหนึ่งแถว: กระบวนการ + เลขอ้างอิง · ขั้นตอนที่ถึง · แถบขั้นตอน · เวลา — กดแล้วไปหน้ารายละเอียด */
export default function NotificationItem({ notification }: { notification: AppNotification }) {
  const view = describe(notification);
  if (!view) return null;
  const unread = !notification.read;

  return (
    <li>
      <Link
        href={view.href}
        onClick={() => markNotificationRead(notification.id)}
        className={cx(
          "flex items-start gap-3 rounded-[20px] border p-3.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick sm:p-4",
          unread ? "border-warn-line bg-warn-bg hover:bg-warn-soft" : "border-line bg-white hover:border-line-strong",
        )}
      >
        <span className={cx("flex size-10 flex-none items-center justify-center rounded-[14px]", ICON_TONE[view.tone])}>
          <NavIcon name={view.icon} size={20} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="min-w-0 truncate text-[13px] text-muted">{t(view.title, view.titleVars)}</span>
            <span className="flex-none text-[11px] text-faint">{timeAgo(notification.createdAt)}</span>
          </span>
          <span className={cx("text-[15px] leading-snug font-semibold break-words", LABEL_TONE[view.tone])}>
            {t(view.label)}
          </span>
          {view.step !== null && <StepBar step={view.step} total={view.totalSteps} tone={view.tone} />}
        </span>
        {unread && (
          <span className="mt-1.5 size-2.5 flex-none rounded-full bg-brick">
            <span className="sr-only">{t("ยังไม่อ่าน")}</span>
          </span>
        )}
      </Link>
    </li>
  );
}
