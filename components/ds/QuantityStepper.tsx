import { cx } from "./cx";
import { t } from "@/lib/i18n";

interface Props {
  value: number;
  /** ชื่อสินค้า — ใช้ใน aria-label ของปุ่ม */
  label: string;
  onDecrease: () => void;
  onIncrease: () => void;
  increaseDisabled?: boolean;
  decreaseDisabled?: boolean;
  /** dark = อยู่ในกล่องพื้นมืด */
  tone?: "light" | "dark";
  /** sm = ขนาดเล็ก (สูง 36px) สำหรับแถวที่มีปุ่มอื่นข้างๆ เช่น ถังขยะ */
  size?: "md" | "sm";
}

/** ปุ่ม − จำนวน + (ห้ามพิมพ์จำนวนเอง — หลักการออกแบบ ข้อ 4) */
export default function QuantityStepper({
  value,
  label,
  onDecrease,
  onIncrease,
  increaseDisabled,
  decreaseDisabled,
  tone = "light",
  size = "md",
}: Props) {
  const dark = tone === "dark";
  const small = size === "sm";
  const button = cx(
    "flex items-center justify-center transition-colors disabled:cursor-not-allowed",
    small ? "h-9 w-8 text-base" : "h-11 w-10 text-lg",
    dark ? "text-cream disabled:text-ink-edge" : "text-brick disabled:text-line-strong",
  );
  return (
    <div
      className={cx(
        "flex items-center rounded-full border",
        small ? "h-9" : "h-11",
        dark ? "border-ink-edge" : "border-[1.5px] border-brick",
      )}
    >
      <button type="button" aria-label={t("ลด {label}", { label: label })} onClick={onDecrease} disabled={decreaseDisabled} className={button}>
        −
      </button>
      <span aria-live="polite" className={cx("min-w-6 text-center font-semibold", small && "text-sm", dark ? "text-cream" : "text-brick")}>
        {value}
      </span>
      <button type="button" aria-label={t("เพิ่ม {label}", { label: label })} onClick={onIncrease} disabled={increaseDisabled} className={button}>
        +
      </button>
    </div>
  );
}
