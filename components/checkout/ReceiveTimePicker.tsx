"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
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

type Day = ReceiveSlot["day"];
type Choice = typeof ASAP | Day;

const DAY_LABEL: Record<Day, string> = { today: "วันนี้", tomorrow: "พรุ่งนี้" };

/**
 * เลือกเวลารับสินค้า: ปุ่ม "เร็วที่สุด / วันนี้ / พรุ่งนี้" แล้วหมุนวงล้อเลือก ชั่วโมง : นาที
 * วงล้อมีเฉพาะเวลาที่ server เปิดให้เลือก (ReceiveSlotService) — ไม่มีช่องพิมพ์ เลือกเวลาที่ใช้ไม่ได้ไม่ได้
 */
export default function ReceiveTimePicker({ legend, asapAvailable, slots, value, onChange }: Props) {
  const slotOfValue = slots.find((s) => s.value === value);
  const choiceOfValue: Choice | null = value === ASAP ? ASAP : (slotOfValue?.day ?? null);
  const [picked, setPicked] = useState<Choice | null>(null);
  const choice = picked ?? choiceOfValue;

  const choices: Choice[] = [
    ...(asapAvailable ? ([ASAP] as const) : []),
    ...(["today", "tomorrow"] as const).filter((d) => slots.some((s) => s.day === d)),
  ];

  const pick = (c: Choice) => {
    setPicked(c);
    if (c === ASAP) return onChange(ASAP);
    // เปลี่ยนวัน → เลือกเวลาแรกของวันนั้นไว้ก่อน แล้วค่อยหมุนวงล้อปรับ
    if (slotOfValue?.day !== c) {
      const first = slots.find((s) => s.day === c);
      if (first) onChange(first.value);
    }
  };

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
      <legend className="mb-1 p-0 text-sm text-muted">{legend}</legend>
      <div role="radiogroup" aria-label={legend} className="flex flex-wrap gap-2">
        {choices.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={choice === c}
            onClick={() => pick(c)}
            className={cx(
              "min-h-11 rounded-full border-[1.5px] px-4 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick",
              choice === c ? "border-ink bg-ink text-cream" : "border-line-strong bg-white text-ink hover:border-ink",
            )}
          >
            {c === ASAP ? t("เร็วที่สุด") : t(DAY_LABEL[c])}
          </button>
        ))}
      </div>

      {choice && choice !== ASAP && (
        <TimeWheels
          slots={slots.filter((s) => s.day === choice)}
          value={slotOfValue?.day === choice ? slotOfValue : null}
          onChange={(s) => onChange(s.value)}
        />
      )}
    </fieldset>
  );
}

/** วงล้อชั่วโมง + นาที ของวันเดียว — นาทีที่มีให้เลือกขึ้นกับชั่วโมง (เช่น ชั่วโมงแรกอาจมีแค่ :30) */
function TimeWheels({ slots, value, onChange }: { slots: ReceiveSlot[]; value: ReceiveSlot | null; onChange: (s: ReceiveSlot) => void }) {
  const current = value ?? slots[0];
  const [hour, minute] = current.time.split(":");
  const hours = [...new Set(slots.map((s) => s.time.split(":")[0]))];
  const minutesOf = (h: string) => slots.filter((s) => s.time.startsWith(`${h}:`)).map((s) => s.time.split(":")[1]);

  const selectHour = (h: string) => {
    const mins = minutesOf(h);
    const m = mins.includes(minute) ? minute : mins[0];
    const s = slots.find((x) => x.time === `${h}:${m}`);
    if (s) onChange(s);
  };
  const selectMinute = (m: string) => {
    const s = slots.find((x) => x.time === `${hour}:${m}`);
    if (s) onChange(s);
  };

  return (
    <div className="relative mx-auto flex w-full max-w-xs items-stretch justify-center gap-2 rounded-[22px] border border-line bg-white px-3">
      {/* แถบไฮไลต์แถวที่เลือก อยู่ "ใต้" ตัวเลข (ไม่ทับข้อความ) */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-1/2 h-11 -translate-y-1/2 rounded-full bg-sand" />
      <Wheel label={t("ชั่วโมง")} items={hours} selected={hour} onSelect={selectHour} />
      <span aria-hidden="true" className="relative flex items-center text-xl font-semibold text-ink">
        :
      </span>
      <Wheel label={t("นาที")} items={minutesOf(hour)} selected={minute} onSelect={selectMinute} />
      <span aria-hidden="true" className="relative flex items-center pl-1 text-sm text-muted">
        {t("น.")}
      </span>
    </div>
  );
}

const ITEM_H = 44;
const VISIBLE = 5;
/** หยุดเลื่อนนานเท่านี้ถือว่าเลือกแถวที่อยู่ตรงกลาง */
const SETTLE_MS = 120;

/** วงล้อเลื่อนขึ้นลง (scroll-snap) — แถวกลางคือค่าที่เลือก · แตะแถวอื่นหรือกดลูกศรขึ้น/ลงก็เลือกได้ */
function Wheel({ label, items, selected, onSelect }: { label: string; items: string[]; selected: string; onSelect: (v: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const settle = useRef<number | undefined>(undefined);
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

  return (
    <div
      ref={ref}
      role="listbox"
      aria-label={label}
      aria-activedescendant={`${label}-${selected}`}
      tabIndex={0}
      onScroll={onScroll}
      onKeyDown={onKeyDown}
      className="relative w-16 snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-brick [&::-webkit-scrollbar]:hidden"
      style={{
        height: ITEM_H * VISIBLE,
        paddingBlock: ITEM_H * Math.floor(VISIBLE / 2),
        // ตัวเลขจางลงเมื่อห่างจากแถวกลาง
        maskImage: "linear-gradient(to bottom, transparent, black 35%, black 65%, transparent)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent, black 35%, black 65%, transparent)",
      }}
    >
      {items.map((v, i) => (
        <div
          key={v}
          id={`${label}-${v}`}
          role="option"
          aria-selected={v === selected}
          onClick={() => go(i)}
          className={cx(
            "flex snap-center cursor-pointer items-center justify-center tabular-nums transition-colors",
            v === selected ? "text-2xl font-semibold text-ink" : "text-xl text-muted",
          )}
          style={{ height: ITEM_H }}
        >
          {v}
        </div>
      ))}
    </div>
  );
}
