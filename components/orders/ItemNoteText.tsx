import { cx } from "@/components/ds";
import { t } from "@/lib/i18n";

/** หมายเหตุของลูกค้าต่อรายการสินค้า (หน้าลูกค้า) — ไม่มีหมายเหตุไม่แสดงอะไร · tone="dark" สำหรับแผงพื้นเข้ม */
export default function ItemNoteText({
  note,
  tone = "light",
  className,
}: {
  note?: string | null;
  tone?: "light" | "dark";
  className?: string;
}) {
  if (!note) return null;
  return (
    <span className={cx("block text-[13px] leading-snug break-words", tone === "dark" ? "text-faint" : "text-muted", className)}>
      {t("หมายเหตุ:")} {note}
    </span>
  );
}
