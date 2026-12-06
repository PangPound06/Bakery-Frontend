import { cx } from "@/components/ds";
import type { StageTone } from "@/lib/notifications";
import { t } from "@/lib/i18n";

const FILLED: Record<StageTone, string> = {
  progress: "bg-brick",
  success: "bg-success",
  danger: "bg-danger",
};

/** แถบขั้นตอนเล็ก ๆ: ช่องที่ผ่านแล้วทึบ ช่องที่ยังไม่ถึงจาง + "ขั้นตอน 3/5" */
export default function StepBar({ step, total, tone }: { step: number; total: number; tone: StageTone }) {
  return (
    <div className="flex items-center gap-2">
      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-label={t("ขั้นตอน {step}/{total}", { step, total })}
        className="flex w-24 flex-none gap-1"
      >
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cx("h-1.5 flex-1 rounded-full", i < step ? FILLED[tone] : "bg-line")} />
        ))}
      </div>
      <span className="text-[11px] text-muted">{t("ขั้นตอน {step}/{total}", { step, total })}</span>
    </div>
  );
}
