"use client";

import { Button, ChoiceCard } from "@/components/ds";
import { formatBaht } from "@/lib/dineIn";
import type { CheckoutMethod } from "@/lib/paymentIntent";
import { t } from "@/lib/i18n";

/** วิธีจ่ายบิล — สามแบบแรกจ่ายเองผ่านระบบ ส่วน staff เรียกพนักงานมาเก็บเงินที่โต๊ะ */
export type BillMethod = CheckoutMethod | "staff";

const METHODS: { value: BillMethod; title: string; description: string }[] = [
  { value: "promptpay", title: "QR พร้อมเพย์ · ยืนยันอัตโนมัติ", description: "สแกนจ่าย ระบบรู้เองเมื่อเงินเข้า ไม่ต้องแนบสลิป" },
  { value: "card", title: "บัตรเครดิต / เดบิต", description: "กรอกบัตรผ่าน Stripe" },
  { value: "transfer", title: "โอนพร้อมเพย์ · ร้านยืนยัน", description: "โอนเข้าบัญชีร้าน แนบสลิป แล้วรอร้านตรวจยอด" },
  { value: "staff", title: "ชำระกับพนักงาน", description: "เงินสดหรือ QR ที่เครื่องของร้าน" },
];

interface Props {
  total: number;
  /** จำนวนรอบที่ครัวยังทำไม่เสร็จ — มากกว่า 0 เช็กบิลไม่ได้ */
  cooking: number;
  /** ยังไม่ได้สั่งอะไรเลย */
  empty: boolean;
  method: BillMethod | null;
  onMethod: (method: BillMethod) => void;
  onCheck: () => void;
}

/** การ์ด "เช็กบิล" — หน้าตาเดียวกับส่วนเลือกวิธีชำระของ checkout ออนไลน์ · เลือกวิธีชำระแล้วกดเช็กบิล (ปุ่มหลักของหน้า) */
export default function CheckoutBox({ total, cooking, empty, method, onMethod, onCheck }: Props) {
  const locked = cooking > 0 || empty;
  const label = empty ? t("ยังไม่มีรายการ") : cooking > 0 ? t("รอครัวอีก {cooking} รอบ", { cooking: cooking }) : method ? t("เช็กบิล") : t("เลือกวิธีชำระก่อน");

  return (
    <div className="flex flex-col gap-5 rounded-[28px] border border-line bg-white p-5 motion-safe:animate-rise sm:p-7">
      <h2 className="m-0 text-xl font-bold">{t("เช็กบิล")}</h2>
      {cooking > 0 && (
        <p className="m-0 rounded-2xl bg-warn-bg px-4 py-3.5 text-sm leading-relaxed text-body">
          {t("ยังมีรอบที่ครัวกำลังทำ เช็กบิลได้เมื่อทุกรอบเสร็จแล้ว")}
        </p>
      )}
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 p-0 text-sm font-semibold text-muted">{t("วิธีชำระเงิน")}</legend>
        <div role="radiogroup" aria-label={t("วิธีชำระเงิน")} className="flex flex-col gap-2">
          {METHODS.map((m) => (
            <ChoiceCard
              key={m.value}
              checked={method === m.value}
              onSelect={() => onMethod(m.value)}
              disabled={locked}
              title={t(m.title)}
              description={t(m.description)}
            />
          ))}
        </div>
      </fieldset>
      <div className="flex items-baseline justify-between border-t border-line pt-4">
        <span className="font-semibold">{t("ยอดชำระ")}</span>
        <span className="text-[28px] font-bold">{formatBaht(total)}</span>
      </div>
      <p className="m-0 -mt-2 text-[13px] text-muted">{t("เมื่อเช็กบิลแล้วจะสั่งอาหารเพิ่มไม่ได้")}</p>
      <Button size="lg" block disabled={locked || !method} onClick={onCheck}>
        {label}
      </Button>
    </div>
  );
}
