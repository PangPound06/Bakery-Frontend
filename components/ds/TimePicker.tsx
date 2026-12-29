"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { t } from "@/lib/i18n";
import { cx } from "./cx";
import { useModal } from "./useModal";

interface Props {
  /** ป้ายเหนือช่อง (ไม่ใส่ = หน้าจอมีป้ายของตัวเองอยู่แล้ว ใช้ title เป็นชื่อช่องแทน) */
  label?: string;
  /** หัวข้อบนแผ่นเลือกเวลา */
  title: string;
  /** เวลาที่เลือกได้ ("HH:MM" เรียงจากเช้าไปเย็น) — วงล้อมีแค่เวลาเหล่านี้ */
  times: string[];
  /** เวลาที่เลือกไว้ (null = ยังไม่เลือก) */
  value: string | null;
  onChange: (time: string) => void;
  /** ข้อความในช่องตอนยังไม่เลือก */
  placeholder?: string;
  /** ข้อความหน้าเวลาในช่อง เช่น "พรุ่งนี้" */
  prefix?: string;
  /** เปิดแผ่นเลือกเวลาทันที (เช่น เพิ่งกดเลือกวัน) — เพิ่มค่าทีละ 1 เพื่อสั่งเปิด (0 = ไม่เปิดเอง) */
  openSignal?: number;
  /** กดยกเลิก/ปิดแผ่นโดยไม่ยืนยัน */
  onCancel?: () => void;
}

/**
 * ช่องเลือกเวลา — แตะแล้วขึ้นแผ่นวงล้อ ชั่วโมง : นาที พร้อมปุ่ม × (ยกเลิก) และ ✓ (ยืนยัน)
 * หมุนวงล้อเปลี่ยนแค่ "ร่าง" กด ✓ ถึงจะเปลี่ยนค่าจริง · ไม่มีช่องพิมพ์ เลือกเวลาที่ใช้ไม่ได้ไม่ได้
 */
export default function TimePicker({ label, title, times, value, onChange, placeholder, prefix, openSignal, onCancel }: Props) {
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  // openSignal มากกว่าครั้งก่อน → เปิดแผ่น (เริ่มที่ 0 จึงเปิดได้ตั้งแต่ render แรกที่ช่องเพิ่งโผล่) · ปรับ state ระหว่าง render แทน effect
  const [lastSignal, setLastSignal] = useState(0);
  const signal = openSignal ?? 0;
  if (signal !== lastSignal) {
    setLastSignal(signal);
    if (signal > 0 && times.length > 0) setOpen(true);
  }

  const shown = value ? t("{time} น.", { time: value }) : (placeholder ?? t("เลือกเวลา"));

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${fieldId}-label`} className={label ? "text-sm text-muted" : "sr-only"}>
        {label ?? title}
      </span>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={`${fieldId}-label ${fieldId}-value`}
        disabled={times.length === 0}
        onClick={() => setOpen(true)}
        className="flex h-[50px] w-full items-center justify-between gap-3 rounded-[14px] border-[1.5px] border-line-strong bg-cream px-4 text-left text-base text-ink transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick disabled:opacity-60"
      >
        <span id={`${fieldId}-value`} className={cx("min-w-0 truncate", !value && "text-faint")}>
          {value && prefix ? `${prefix} · ` : ""}
          {shown}
        </span>
        <ClockIcon />
      </button>
      {open && (
        <TimeSheet
          title={title}
          times={times}
          initial={value && times.includes(value) ? value : times[0]}
          onCancel={() => {
            setOpen(false);
            onCancel?.();
          }}
          onConfirm={(time) => {
            setOpen(false);
            onChange(time);
          }}
        />
      )}
    </div>
  );
}

/** แผ่นวงล้อ: มือถือเลื่อนขึ้นจากล่าง · จอใหญ่เป็นกล่องกลางจอ */
function TimeSheet({
  title,
  times,
  initial,
  onCancel,
  onConfirm,
}: {
  title: string;
  times: string[];
  initial: string;
  onCancel: () => void;
  onConfirm: (time: string) => void;
}) {
  const titleId = useId();
  const [draft, setDraft] = useState(initial);
  useModal(true, onCancel);

  const [hour, minute] = draft.split(":");
  const hours = [...new Set(times.map((x) => x.split(":")[0]))];
  const minutesOf = (h: string) => times.filter((x) => x.startsWith(`${h}:`)).map((x) => x.split(":")[1]);

  const selectHour = (h: string) => {
    const mins = minutesOf(h);
    setDraft(`${h}:${mins.includes(minute) ? minute : mins[0]}`);
  };

  return (
    <div
      // z สูงกว่าแผนที่ Leaflet (pane 400 / control 1000) ที่อยู่หน้าชำระเงิน — ไม่งั้นแผนที่โผล่ทับแผ่น
      className="fixed inset-0 z-[1100] flex items-end justify-center bg-ink/45 backdrop-blur-sm motion-safe:animate-fade sm:items-center sm:p-6"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] bg-cream px-5 pt-4 pb-[calc(24px+env(safe-area-inset-bottom))] font-body text-ink motion-safe:animate-sheet sm:max-w-[400px] sm:rounded-[32px] sm:pb-6 sm:motion-safe:animate-rise"
      >
        <div className="grid grid-cols-[44px_1fr_44px] items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            aria-label={t("ยกเลิก")}
            className="flex size-11 items-center justify-center rounded-full border-[1.5px] border-line-strong bg-white text-ink transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick"
          >
            <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <h2 id={titleId} className="m-0 text-center font-display text-lg font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => onConfirm(draft)}
            aria-label={t("ยืนยัน")}
            className="flex size-11 items-center justify-center rounded-full bg-brick text-white transition-colors hover:bg-brick-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick"
          >
            <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </button>
        </div>

        <div className="relative mx-auto mt-5 flex w-full max-w-[280px] items-stretch justify-center gap-3">
          {/* แถบไฮไลต์แถวที่เลือก อยู่ "ใต้" ตัวเลข (ไม่ทับข้อความ) */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-12 -translate-y-1/2 rounded-full bg-sand" />
          <Wheel label={t("ชั่วโมง")} items={hours} selected={hour} onSelect={selectHour} />
          <span aria-hidden="true" className="relative flex items-center text-2xl font-semibold">
            :
          </span>
          <Wheel label={t("นาที")} items={minutesOf(hour)} selected={minute} onSelect={(m) => setDraft(`${hour}:${m}`)} />
        </div>
      </div>
    </div>
  );
}

const ITEM_H = 48;
/** สูง 5 แถว (จอเตี้ย 3 แถว) เว้นบน-ล่างให้แถวแรก/สุดท้ายเลื่อนมาอยู่กลางได้ — คิดจาก ITEM_H */
const WHEEL_SIZE = "h-60 py-24 short:h-36 short:py-12";
/** หยุดเลื่อนนานเท่านี้ถือว่าเลือกแถวที่อยู่ตรงกลาง */
const SETTLE_MS = 120;

/** วงล้อเลื่อนขึ้นลง (scroll-snap) — แถวกลางคือค่าที่เลือก · แตะแถวอื่นหรือกดลูกศรขึ้น/ลงก็เลือกได้ */
function Wheel({ label, items, selected, onSelect }: { label: string; items: string[]; selected: string; onSelect: (v: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const settle = useRef<number | undefined>(undefined);
  const baseId = useId();
  const index = Math.max(0, items.indexOf(selected));

  // ค่าเปลี่ยนจากข้างนอก (หรือรายการเปลี่ยน) → เลื่อนให้แถวที่เลือกอยู่ตรงกลาง
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && Math.round(el.scrollTop / ITEM_H) !== index) el.scrollTo({ top: index * ITEM_H });
  }, [index, items.length]);

  useEffect(() => () => window.clearTimeout(settle.current), []);

  const onScroll = () => {
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const i = Math.min(items.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM_H)));
      if (items[i] !== selected) onSelect(items[i]);
    }, SETTLE_MS);
  };

  const go = (i: number) => {
    const next = Math.min(items.length - 1, Math.max(0, i));
    ref.current?.scrollTo({ top: next * ITEM_H, behavior: "smooth" });
    if (items[next] !== selected) onSelect(items[next]);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") go(index + 1);
    else if (e.key === "ArrowUp") go(index - 1);
    else return;
    e.preventDefault();
  };

  const fade = "linear-gradient(to bottom, transparent, black 35%, black 65%, transparent)";

  return (
    <div
      ref={ref}
      role="listbox"
      aria-label={label}
      aria-activedescendant={`${baseId}-${selected}`}
      tabIndex={0}
      onScroll={onScroll}
      onKeyDown={onKeyDown}
      className={cx(
        WHEEL_SIZE,
        "relative w-20 snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-brick [&::-webkit-scrollbar]:hidden",
      )}
      style={{ maskImage: fade, WebkitMaskImage: fade }}
    >
      {items.map((v, i) => (
        <div
          key={v}
          id={`${baseId}-${v}`}
          role="option"
          aria-selected={v === selected}
          onClick={() => go(i)}
          className={cx(
            "flex snap-center cursor-pointer items-center justify-center tabular-nums transition-colors",
            v === selected ? "text-[28px] font-semibold text-ink" : "text-2xl text-muted",
          )}
          style={{ height: ITEM_H }}
        >
          {v}
        </div>
      ))}
    </div>
  );
}

function ClockIcon() {
  return (
    <svg className="size-5 flex-none text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" strokeWidth={1.75} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 7v5l3 2" />
    </svg>
  );
}
