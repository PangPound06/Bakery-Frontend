import { dateLocale, t } from "@/lib/i18n";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "เมื่อสักครู่" · "5 นาทีที่แล้ว" · "3 ชั่วโมงที่แล้ว" · เกินวัน = วันที่ + เวลา (เวลาไทย) */
export function timeAgo(iso: string | null, now = Date.now()): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Math.max(0, now - then);
  if (diff < MINUTE) return t("เมื่อสักครู่");
  if (diff < HOUR) return t("{n} นาทีที่แล้ว", { n: String(Math.floor(diff / MINUTE)) });
  if (diff < DAY) return t("{n} ชั่วโมงที่แล้ว", { n: String(Math.floor(diff / HOUR)) });
  return new Date(then).toLocaleString(dateLocale(), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Bangkok",
  });
}
