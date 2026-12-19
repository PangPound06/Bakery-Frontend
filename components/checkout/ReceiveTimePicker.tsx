"use client";

import { useState } from "react";
import { cx, TimePicker } from "@/components/ds";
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
 * เลือกเวลารับสินค้า: ปุ่ม "เร็วที่สุด / วันนี้ / พรุ่งนี้" → เลือกวันแล้วขึ้นแผ่นวงล้อ ชั่วโมง : นาที (× ยกเลิก / ✓ ยืนยัน)
 * วงล้อมีเฉพาะเวลาที่ server เปิดให้เลือก (ReceiveSlotService)
 */
export default function ReceiveTimePicker({ legend, asapAvailable, slots, value, onChange }: Props) {
  const slotOfValue = slots.find((s) => s.value === value);
  const choiceOfValue: Choice | null = value === ASAP ? ASAP : (slotOfValue?.day ?? null);
  const [picked, setPicked] = useState<Choice | null>(null);
  const [openSignal, setOpenSignal] = useState(0);
  const choice = picked ?? choiceOfValue;

  const choices: Choice[] = [
    ...(asapAvailable ? ([ASAP] as const) : []),
    ...(["today", "tomorrow"] as const).filter((d) => slots.some((s) => s.day === d)),
  ];

  const pick = (c: Choice) => {
    setPicked(c);
    if (c === ASAP) return onChange(ASAP);
    setOpenSignal((n) => n + 1); // เลือกวัน → ขึ้นวงล้อให้เลือกเวลาเลย
  };

  const daySlots = choice && choice !== ASAP ? slots.filter((s) => s.day === choice) : [];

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
        <TimePicker
          label={t("เวลา")}
          title={t(DAY_LABEL[choice])}
          prefix={t(DAY_LABEL[choice])}
          times={daySlots.map((s) => s.time)}
          value={slotOfValue?.day === choice ? slotOfValue.time : null}
          openSignal={openSignal}
          onChange={(time) => {
            const s = daySlots.find((x) => x.time === time);
            if (s) onChange(s.value);
          }}
          // ยกเลิกโดยยังไม่เคยยืนยันเวลาของวันนี้ → กลับไปเป็นตัวเลือกเดิม
          onCancel={() => {
            if (slotOfValue?.day !== choice) setPicked(null);
          }}
        />
      )}
    </fieldset>
  );
}
