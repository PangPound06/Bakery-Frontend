import type { ReactNode } from "react";
import { cx } from "@/components/ds";
import BackLink from "./BackLink";
import NavIcon from "./NavIcon";
import { t } from "@/lib/i18n";

interface Props {
  title: ReactNode;
  /** บรรทัดเล็กใต้หัวข้อ — เยื้องให้ตรงกับตัวอักษรแรกของหัวข้อเมื่อมีปุ่มย้อนกลับ */
  sub?: ReactNode;
  /** มีค่า = แสดงปุ่ม "<" หน้าหัวข้อ (ไม่มีวงกลมรอบ ตามดีไซน์) กดแล้วย้อนไปหน้าที่มา
   *  ใช้ backHref เฉพาะตอนไม่มีหน้าก่อนหน้าในเว็บ (เปิดลิงก์ตรง/รีเฟรช) */
  backHref?: string;
  /** ย้อนภายในหน้าเดียวกัน (เช่น กลับไปขั้นก่อนหน้า) — มีค่าแล้วใช้แทน backHref */
  onBack?: () => void;
  backLabel?: string;
  /** "desktop" = แสดงปุ่ม < เฉพาะจอคอม (xl) — หน้าที่เป็นแท็บของแถบล่างบนมือถือ (เช่น ออเดอร์) ไม่ต้องมีปุ่มย้อน */
  backOn?: "all" | "desktop";
  /** ปุ่ม/ป้ายชิดขวาของหัวข้อ */
  right?: ReactNode;
  className?: string;
}

/**
 * หัวหน้าแบบแอป: [<] หัวข้อ ······ [ปุ่มขวา]
 *
 * ลูกศรอยู่บรรทัดเดียวกับหัวข้อเท่านั้น (จัดกึ่งกลางกับบรรทัดหัวข้อ ไม่ใช่ทั้งก้อน)
 * พื้นที่กดของลูกศรสูง 44px แต่ไม่ดันความสูงบรรทัด (margin ติดลบ)
 */
export default function PageHeader({ title, sub, backHref, onBack, backLabel = t("ย้อนกลับ"), backOn = "all", right, className }: Props) {
  const desktopOnly = backOn === "desktop";
  const hasBack = Boolean(onBack || backHref);
  const backClass = cx(
    "-my-1 -ml-2.5 h-11 w-9 flex-none items-center justify-center text-ink hover:text-brick focus-visible:outline-2 focus-visible:outline-brick",
    desktopOnly ? "hidden xl:flex" : "flex",
  );
  return (
    <div className={cx("flex items-start gap-3", className)}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-0.5">
          {onBack ? (
            <button type="button" onClick={onBack} aria-label={backLabel} className={backClass}>
              <NavIcon name="back" size={24} className="-translate-y-px" />
            </button>
          ) : (
            backHref && (
              <BackLink fallbackHref={backHref} aria-label={backLabel} className={backClass}>
                <NavIcon name="back" size={24} className="-translate-y-px" />
              </BackLink>
            )
          )}
          <h1 className="m-0 min-w-0 flex-1 font-display text-[26px] leading-normal font-bold break-words sm:text-[32px]">
            {title}
          </h1>
        </div>
        {sub && <p className={cx("m-0 text-[13px] text-muted sm:text-sm", hasBack && (desktopOnly ? "xl:pl-7" : "pl-7"))}>{sub}</p>}
      </div>
      {right && <div className="flex flex-none items-center pt-1">{right}</div>}
    </div>
  );
}
