"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/components/ds";
import { ASAP, type ReceiveSlot } from "@/lib/checkout";
import { t } from "@/lib/i18n";

interface Props {
  legend: string;
  asapAvailable: boolean;
  slots: ReceiveSlot[];
  /** ASAP / slot.value / null = ยังไม่ได้เลือก */
  value: string | null;
  onChange: (value: string) => void;
}

const DAY_LABEL: Record<ReceiveSlot["day"], string> = { today: "วันนี้", tomorrow: "พรุ่งนี้" };

/** เลือกเวลารับสินค้าเป็นปุ่ม (ไม่มีช่องพิมพ์เวลา) แยกเป็นวันนี้ / พรุ่งนี้ */
export default function ReceiveTimePicker({ legend, asapAvailable, slots, value, onChange }: Props) {
  const days = (["today", "tomorrow"] as const)
    .map((day) => ({ day, slots: slots.filter((s) => s.day === day) }))
    .filter((g) => g.slots.length > 0 || (g.day === "today" && asapAvailable));

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
      <legend className="mb-1 p-0 text-sm text-muted">{legend}</legend>
      {days.map((group) => (
        <div key={group.day} className="flex min-w-0 flex-col gap-2">
          <p className="m-0 text-[13px] font-semibold text-muted">{t(DAY_LABEL[group.day])}</p>
          <ChipRow label={`${legend} ${t(DAY_LABEL[group.day])}`}>
            {group.day === "today" && asapAvailable && (
              <Chip label={t("เร็วที่สุด")} checked={value === ASAP} onSelect={() => onChange(ASAP)} />
            )}
            {group.slots.map((s) => (
              <Chip key={s.value} label={t("{time} น.", { time: s.time })} checked={value === s.value} onSelect={() => onChange(s.value)} />
            ))}
          </ChipRow>
        </div>
      ))}
    </fieldset>
  );
}

/**
 * แถวปุ่มเวลาที่ปัดแนวนอนได้ — ถ้ายังมีเวลาซ่อนอยู่ทางขวา จะมีแถบจางที่ขอบขวาและข้อความ "ปัดดูเวลาอื่น"
 * (แถบจางอยู่ช่องว่างท้ายแถว ไม่บังข้อความบนปุ่มที่กดได้ เพราะปุ่มที่ถูกจางยังเลื่อนเข้ามาได้)
 */
function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [moreRight, setMoreRight] = useState(false);

  const measure = useCallback(() => {
    const el = ref.current;
    if (el) setMoreRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const first = requestAnimationFrame(measure);
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    return () => {
      cancelAnimationFrame(first);
      resize.disconnect();
    };
  }, [measure]);

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="relative min-w-0">
        <div
          ref={ref}
          role="radiogroup"
          aria-label={label}
          onScroll={measure}
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
        >
          {children}
        </div>
        {moreRight && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-white to-transparent"
          />
        )}
      </div>
      {moreRight && <p className="m-0 text-xs text-muted">{t("ปัดไปทางขวาเพื่อดูเวลาอื่น →")}</p>}
    </div>
  );
}

function Chip({ label, checked, onSelect }: { label: string; checked: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cx(
        "min-h-11 flex-none rounded-full border-[1.5px] px-4 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick",
        checked ? "border-ink bg-ink text-cream" : "border-line-strong bg-white text-ink hover:border-ink",
      )}
    >
      {label}
    </button>
  );
}
