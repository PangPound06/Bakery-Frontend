import { cx } from "@/components/ds";
import { t } from "@/lib/i18n";

interface Props {
  labels: string[];
  /** ขั้นปัจจุบัน (ก่อนหน้านี้ = เสร็จแล้ว) · labels.length = เสร็จครบทุกขั้น */
  now: number;
  tone?: "light" | "dark";
  /** ชื่อของลำดับขั้น สำหรับโปรแกรมอ่านหน้าจอ เช่น "ขั้นตอนออเดอร์" */
  label: string;
}

/**
 * แถบขั้นตอนแบบจุด — เสร็จแล้วเขียว · ขั้นปัจจุบันมีวงรอบ · ยังไม่ถึงสีจาง
 * ป้ายแต่ละขั้นอยู่ใต้จุดของตัวเอง (คนละแถวกับเส้น ไม่ทับกัน)
 */
export default function OrderStepper({ labels, now, tone = "light", label }: Props) {
  const n = labels.length;
  const dark = tone === "dark";
  const half = 50 / n;
  const done = Math.min(Math.max(now, 0), n - 1) * (100 / n);
  return (
    <ol aria-label={label} className="relative m-0 grid list-none p-0" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      <span
        aria-hidden="true"
        className={cx("absolute top-[5px] h-0.5", dark ? "bg-ink-line" : "bg-line")}
        style={{ left: `${half}%`, right: `${half}%` }}
      />
      <span aria-hidden="true" className="absolute top-[5px] h-0.5 bg-success" style={{ left: `${half}%`, width: `${done}%` }} />
      {labels.map((text, i) => {
        const state = i < now ? "done" : i === now ? "current" : "todo";
        return (
          <li
            key={text}
            aria-current={state === "current" ? "step" : undefined}
            className="relative z-[1] flex flex-col items-center gap-2"
          >
            <span
              className={cx(
                "size-3 rounded-full",
                state === "done" && "bg-success",
                state === "current" && (dark ? "bg-apricot ring-4 ring-ink-line" : "bg-ink ring-4 ring-warn-soft"),
                state === "todo" && (dark ? "bg-ink-edge" : "bg-line-strong"),
              )}
            />
            <span
              className={cx(
                "text-center text-[11px] leading-snug sm:text-xs",
                state === "current" ? "font-bold" : "font-medium",
                state === "todo" ? (dark ? "text-faint" : "text-muted") : dark ? "text-cream" : "text-ink",
              )}
            >
              {text}
              <span className="sr-only">{state === "done" ? t(" (เสร็จแล้ว)") : state === "current" ? t(" (ขั้นปัจจุบัน)") : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
