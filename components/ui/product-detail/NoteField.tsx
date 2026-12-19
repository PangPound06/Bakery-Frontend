"use client";

import { TextField } from "@/components/ds";
import { t } from "@/lib/i18n";
import { ITEM_NOTE_MAX } from "./shared";

/** ใกล้เต็มเท่านี้ค่อยโชว์ตัวนับ — ปกติหมายเหตุสั้นๆ ไม่ต้องเห็นตัวเลข */
const SHOW_COUNT_FROM = ITEM_NOTE_MAX - 40;

/** ช่องหมายเหตุถึงร้านของรายการที่กำลังจะเพิ่มลงตะกร้า (ใต้ปุ่มจำนวน/เพิ่มลงตะกร้า) */
export default function NoteField({ value, onChange }: { value: string; onChange: (note: string) => void }) {
  return (
    <TextField
      label={t("หมายเหตุถึงร้าน (ไม่บังคับ)")}
      placeholder={t("เช่น ไม่หวาน, ใส่กล่องของขวัญ")}
      value={value}
      maxLength={ITEM_NOTE_MAX}
      onChange={(e) => onChange(e.target.value)}
      help={value.length >= SHOW_COUNT_FROM ? `${value.length}/${ITEM_NOTE_MAX}` : undefined}
    />
  );
}
