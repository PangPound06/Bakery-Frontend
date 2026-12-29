"use client";

import { useEffect, useState } from "react";
import { authHeaders } from "@/lib/auth";
import SlipPicker from "./SlipPicker";
import { t, dateLocale } from "@/lib/i18n";

/**
 * TransferPaymentPanel — โอนเข้าพร้อมเพย์ของร้านตรง แล้วแอดมินตรวจยอดเอง
 *
 * ═══ ต่างจาก PromptPayPanel (Stripe) ยังไง ═══
 * QR นี้สร้างจากเลขพร้อมเพย์ของร้าน เงินเข้าบัญชีร้านทันที ไม่ผ่าน Stripe
 * แต่ไม่มีใครบอกระบบอัตโนมัติว่าเงินเข้าแล้ว ลูกค้าจึงต้องกด "แจ้งโอนแล้ว"
 * แล้วรอแอดมินเช็กยอดในแอปธนาคารก่อน order จะเป็น "ชำระแล้ว"
 *
 * การกดแจ้งโอนไม่ได้ยืนยันการจ่ายเงิน — แค่หยุดเวลาหมดอายุและส่งเรื่องให้แอดมิน
 * ต้องแนบสลิปที่มี QR ของธนาคารทุกครั้ง (ตรวจในเบราว์เซอร์ และ backend ตรวจซ้ำ)
 */

interface Props {
  orderId: number;
  ordCode: string;
  /** รูป QR แบบ data URL — สแกนด้วยแอปธนาคารจริงได้ */
  qrImageUrl: string;
  total: number;
  /** เลขพร้อมเพย์ของร้านแบบซ่อนบางส่วน ให้ลูกค้าเทียบกับที่แอปธนาคารแสดง */
  promptPayId?: string;
  accountName?: string;
  expiresInSeconds: number;
  apiUrl?: string;
  /** แจ้งโอนสำเร็จ (หรือแจ้งไปแล้วก่อนหน้า) → ไปหน้ารอตรวจสอบ */
  onSubmitted: () => void;
  onCancel: () => void;
}

const formatPrice = (n: number) =>
  n.toLocaleString(dateLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

export default function TransferPaymentPanel({
  orderId,
  ordCode,
  qrImageUrl,
  total,
  promptPayId,
  accountName,
  expiresInSeconds,
  apiUrl,
  onSubmitted,
  onCancel,
}: Props) {
  const [secondsLeft, setSecondsLeft] = useState(expiresInSeconds);
  /** สลิปที่ผ่านการตรวจ QR แล้วเท่านั้น */
  const [slip, setSlip] = useState<File | null>(null);
  const [busy, setBusy] = useState<"submit" | "cancel" | null>(null);
  const [error, setError] = useState("");

  const expired = secondsLeft <= 0;

  useEffect(() => {
    if (expired) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, expired]);

  const handleSubmit = async () => {
    if (!slip) return;
    setBusy("submit");
    setError("");
    try {
      const form = new FormData();
      form.append("slip", slip);
      // ไม่ตั้ง Content-Type เอง — เบราว์เซอร์ใส่ boundary ของ multipart ให้
      const res = await fetch(`${apiUrl}/api/checkout/transfer/${orderId}/submit`, {
        method: "POST",
        headers: authHeaders(),
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        onSubmitted();
        return;
      }
      setError(data.error || t("แจ้งโอนไม่สำเร็จ กรุณาลองใหม่"));
    } catch {
      setError(t("เชื่อมต่อ server ไม่ได้ กรุณาลองใหม่"));
    }
    setBusy(null);
  };

  const handleCancel = async () => {
    setBusy("cancel");
    try {
      const res = await fetch(`${apiUrl}/api/checkout/cancel/${orderId}`, {
        method: "POST",
        headers: authHeaders(),
      });
      // 409 = แจ้งโอนไปแล้ว ยกเลิกเองไม่ได้ → ไปหน้ารอตรวจสอบแทน
      if (res.status === 409) {
        onSubmitted();
        return;
      }
    } catch {
      /* ยกเลิกไม่สำเร็จก็ไม่เป็นไร order จะหมดอายุเองตามเวลา */
    }
    onCancel();
  };

  return (
    <div className="bg-white rounded-[28px] border border-line p-6 md:p-8">
      {/* จอเตี้ย (short): QR ซ้าย ชื่อขั้นตอนกับยอดเงินขวา — เห็นครบโดยไม่ต้องเลื่อน */}
      <div className="short:mb-5 short:grid short:grid-cols-[auto_minmax(0,1fr)] short:gap-x-5 short:gap-y-3">
        <div className="text-center mb-6 short:mb-0 short:self-end">
          <h2 className="font-display text-[28px] short:text-xl font-bold text-ink mb-1">{t("โอนผ่านพร้อมเพย์")}</h2>
          <p className="text-sm text-muted">
            {t("สแกน QR ด้วยแอปธนาคาร โอนแล้วกด \"แจ้งโอนแล้ว\" ด้านล่าง")}
          </p>
        </div>

        {/* ═══ ยอดเงิน ═══ */}
        <div className="text-center mb-5 short:mb-0 short:self-start">
          <p className="text-4xl short:text-3xl font-bold text-ink">{t("฿")}{formatPrice(total)}</p>
          {ordCode && <p className="text-xs text-muted mt-1">{t("คำสั่งซื้อ")} {ordCode}</p>}
        </div>

        {/* ═══ QR ═══ */}
        <div className="flex flex-col items-center mb-5 short:order-first short:row-span-2 short:mb-0">
          <div
            className={`relative rounded-2xl border-2 p-4 short:p-3 bg-white ${
              expired ? "border-line" : "border-warn-line"
            }`}
          >
            <img
              src={qrImageUrl}
              alt={t("QR พร้อมเพย์ของร้าน")}
              width={260}
              height={260}
              className={`size-[260px] short:size-[200px] object-contain ${expired ? "opacity-20 grayscale" : ""}`}
            />
            {expired && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-white/85 px-6 text-center">
                <span className="text-4xl mb-2">⏰</span>
                <p className="font-semibold text-body">{t("หมดเวลาโอนแล้ว")}</p>
                <p className="text-xs text-muted mt-1">{t("ถ้าโอนไปแล้ว กดแจ้งโอนทันที หรือติดต่อร้าน")}</p>
              </div>
            )}
          </div>

          {/* มือถือสแกนหน้าจอตัวเองไม่ได้ — บันทึกรูปแล้วเลือกจากแกลเลอรีในแอปธนาคารแทน */}
          <a
            href={qrImageUrl}
            download={`promptpay-${ordCode || orderId}.png`}
            className="mt-3 text-sm font-medium text-brick underline hover:text-brick-hover"
          >
            {t("บันทึกรูป QR (สำหรับสแกนจากแกลเลอรี)")}
          </a>

          {(promptPayId || accountName) && (
            <p className="mt-2 text-xs text-muted text-center">
              {t("พร้อมเพย์")} {promptPayId}
              {accountName ? ` · ${accountName}` : ""}
            </p>
          )}
        </div>
      </div>

      {!expired && (
        <p className="text-center text-sm text-warn-ink font-medium mb-5">
          {t("กรุณาโอนและแจ้งภายใน")} {mmss(secondsLeft)} {t("นาที")}
        </p>
      )}

      {/* ═══ สลิป (บังคับ) ═══ */}
      <div className="bg-warn-bg rounded-xl p-4 mb-5">
        <p className="text-sm font-semibold text-ink mb-1">
          {t("แนบสลิป")} <span className="text-error">*</span>
        </p>
        <p className="text-xs text-warn-ink mb-3">
          {t("ใช้รูปสลิปจากแอปธนาคาร (JPG/PNG) ที่เห็น QR Code ชัดเจน")}
        </p>
        <SlipPicker disabled={busy !== null} onValidSlipChange={setSlip} />
      </div>

      {error && (
        <div className="mb-4 bg-danger-soft border border-danger-line text-error px-4 py-3 rounded-2xl text-sm text-center">
          {error}
        </div>
      )}

      {/* ═══ ปุ่ม ═══ */}
      <button
        onClick={handleSubmit}
        disabled={!slip || busy !== null}
        className="w-full min-h-14 mb-3 rounded-full font-semibold text-white bg-brick hover:bg-brick-hover transition-colors disabled:bg-line disabled:text-muted disabled:cursor-not-allowed"
      >
        {busy === "submit" ? t("กำลังแจ้งโอน...") : t("✅ แจ้งโอนแล้ว")}
      </button>
      {!slip && (
        <p className="-mt-1 mb-3 text-xs text-center text-muted">{t("แนบสลิปที่มี QR Code ก่อนจึงจะแจ้งโอนได้")}</p>
      )}
      <button
        onClick={handleCancel}
        disabled={busy !== null}
        className="w-full min-h-12 rounded-full font-semibold border-[1.5px] border-ink text-ink hover:bg-ink/5 transition-colors disabled:opacity-50"
      >
        {busy === "cancel" ? t("กำลังยกเลิก...") : t("ยกเลิก (ยังไม่ได้โอน)")}
      </button>

      <p className="text-xs text-muted text-center mt-3">
        {t("ร้านจะยืนยันคำสั่งซื้อหลังตรวจพบยอดโอนในบัญชี")}
      </p>
    </div>
  );
}
