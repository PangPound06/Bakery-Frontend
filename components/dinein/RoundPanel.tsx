"use client";

import { Button, QuantityStepper, TextField } from "@/components/ds";
import { isPoundOption } from "@/components/cart/cartUtils";
import { BUFFET_MINUTES, formatBaht, MAX_NOTE_LENGTH } from "@/lib/dineIn";
import type { CartItem } from "@/types/cart";
import { rowCanIncrease } from "./menu";
import { t } from "@/lib/i18n";
import ItemNoteText from "@/components/orders/ItemNoteText";

interface Props {
  roundNo: number;
  items: CartItem[];
  subtotal: number;
  buffet: boolean;
  /** หมดเวลาบุฟเฟต์ — สั่งเพิ่มไม่ได้ */
  closed: boolean;
  note: string;
  onNoteChange: (note: string) => void;
  /** กำลังแก้รายการในรอบ */
  busy: boolean;
  sending: boolean;
  error: string;
  onQuantity: (item: CartItem, quantity: number) => void;
  /** เอารายการนี้ออก (กดทีเดียว ไม่ต้องลดทีละชิ้น) */
  onRemove: (item: CartItem) => void;
  /** ขอเอาทุกรายการออก — หน้าจอถามยืนยันก่อน */
  onClearAll: () => void;
  onSend: () => void;
}

/** การ์ด "รอบที่ n" (หน้าตะกร้าทานที่ร้าน) — รายการที่ยังไม่ส่ง หมายเหตุถึงครัว และปุ่มส่งเข้าครัว (ปุ่มหลักของหน้า) */
export default function RoundPanel({
  roundNo,
  items,
  subtotal,
  buffet,
  closed,
  note,
  onNoteChange,
  busy,
  sending,
  error,
  onQuantity,
  onRemove,
  onClearAll,
  onSend,
}: Props) {
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const canSend = count > 0 && !closed && !busy;
  const sendLabel = closed ? t("หมดเวลาบุฟเฟต์แล้ว") : t("ส่งเข้าครัว · {count} รายการ", { count: count });

  return (
    <div className="flex flex-col gap-4 rounded-[28px] border border-line bg-white p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className="m-0 text-xl font-bold">
          {t("รอบที่")} {roundNo} <span className="text-sm font-normal text-muted">· {t("ยังไม่ได้ส่ง")}</span>
        </h2>
        <TrashButton label={t("เอาทุกรายการออก")} disabled={busy} onClick={onClearAll} />
      </div>

      {closed && (
        <p className="m-0 rounded-2xl bg-danger-soft px-4 py-3.5 text-sm leading-relaxed text-danger">
          {t("หมดเวลาสั่งบุฟเฟต์")} {BUFFET_MINUTES} {t("นาทีแล้ว สั่งเพิ่มไม่ได้ · รายการที่ส่งไปแล้วยังทำต่อตามปกติ")}
        </p>
      )}

      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {items.map((item) => {
          const pound = isPoundOption(item.selectedOption);
          // บุฟเฟต์: ไม่ต้องบอกราคาหรือ "รวมในบุฟเฟต์" ทุกแถว — มีแค่ตัวเลือก (ถ้ามี) ไม่มีก็ไม่แสดงบรรทัดนี้
          const detail = [item.selectedOption, buffet ? null : formatBaht(item.subtotal)].filter(Boolean).join(" · ");
          return (
            <li key={item.id} className="flex items-center gap-2.5 border-b border-line pb-3 last:border-b-0 last:pb-0">
              <span className="size-12 flex-none overflow-hidden rounded-[14px] bg-sand">
                {item.image && (
                  // รูปสินค้ามาจากหลายโดเมน (ตั้งค่าใน admin) — ใช้ img ธรรมดา
                  <img src={item.image} alt="" className="size-full object-cover" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold break-words">{item.productName}</span>
                {detail && <span className="block text-[13px] text-muted">{detail}</span>}
                <ItemNoteText note={item.note} />
              </span>
              {pound ? (
                // เค้กปอนด์เปลี่ยนจำนวนไม่ได้ (นับเป็นชิ้นใน stock) — เอาออกแล้วเลือกใหม่
                <span className="flex-none text-sm text-muted">× {item.quantity}</span>
              ) : (
                <QuantityStepper
                  size="sm"
                  label={item.productName}
                  value={item.quantity}
                  onDecrease={() => onQuantity(item, item.quantity - 1)}
                  onIncrease={() => onQuantity(item, item.quantity + 1)}
                  decreaseDisabled={busy}
                  increaseDisabled={busy || closed || !rowCanIncrease(item, items)}
                />
              )}
              <TrashButton label={t("เอา {name} ออก", { name: item.productName })} disabled={busy} onClick={() => onRemove(item)} />
            </li>
          );
        })}
      </ul>

      <TextField
        label={t("หมายเหตุถึงครัว (ไม่บังคับ)")}
        value={note}
        maxLength={MAX_NOTE_LENGTH}
        onChange={(e) => onNoteChange(e.target.value)}
        disabled={closed}
        placeholder={t("เช่น ไม่หวาน แยกจาน")}
        help={`${note.length}/${MAX_NOTE_LENGTH}`}
      />

      <div className="flex items-baseline justify-between border-t border-line pt-3.5">
        <span className="text-muted">{count} {t("รายการ")}</span>
        <span className="text-[22px] font-bold">{buffet ? t("รวมในบุฟเฟต์") : formatBaht(subtotal)}</span>
      </div>

      {error && (
        <p role="alert" className="m-0 rounded-2xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <Button size="lg" block disabled={!canSend} loading={sending} onClick={onSend}>
        {sendLabel}
      </Button>
    </div>
  );
}

/** ปุ่มถังขยะวงกลม (แบบเดียวกับตะกร้าออนไลน์ ขนาดเล็กให้เข้าแถวกับปุ่มจำนวน) */
function TrashButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-9 flex-none items-center justify-center rounded-full bg-sand text-muted transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick disabled:opacity-50"
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" />
      </svg>
    </button>
  );
}
