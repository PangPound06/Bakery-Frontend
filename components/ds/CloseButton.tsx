"use client";

import { t } from "@/lib/i18n";

/**
 * ปุ่ม × ปิดหน้าต่าง — วงกลมพื้นแดง ขอบขาว ให้เด่นบนแถบหัวสีส้มอิฐ
 * ขนาด 44px ตามขนาดที่นิ้วกดได้สบาย · ใช้แทนปุ่ม "ปิด" ด้านล่างหน้าต่าง
 */
export default function CloseButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={t("ปิด")}
      className="flex size-11 flex-none items-center justify-center rounded-full bg-error text-white ring-2 ring-white/80 transition-colors hover:bg-error/90 disabled:opacity-50"
    >
      <svg className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  );
}
