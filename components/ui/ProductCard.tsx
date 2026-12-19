"use client";

import Link from "next/link";
import { cx } from "@/components/ds";
import NavIcon from "@/components/layout/NavIcon";
import { formatBaht } from "@/lib/dineIn";
import { FRESH_STOCK_VALUE } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { useBuffetDining } from "@/lib/useOrderMode";

interface ProductOption {
  name: string;
  extraPrice: number;
}

interface Product {
  id: number;
  name: string;
  type: string;
  category: string;
  price: number;
  img: string;
  description?: string;
  stockQuantity?: number;
  isAvailable?: boolean;
  /** JSON string ของ ProductOption[] */
  options?: string | null;
}

/** เหลือน้อยกว่าหรือเท่านี้ บอกจำนวนที่เหลือ */
const LOW_STOCK = 5;

const optionCount = (raw?: string | null) => {
  if (!raw) return 0;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProductOption[]).length : 0;
  } catch {
    return 0;
  }
};

/** URL หน้าสินค้า — ชื่อสินค้าแทนช่องว่างด้วย "-" (ตรงกับ [category]/[name]) */
export const productHref = (category: string, name: string) => `/${category}/${name.replace(/\s+/g, "-")}`;

/**
 * การ์ดสินค้า — ทั้งใบกดไปหน้าสินค้า (เลือกขนาด/ตัวเลือกแล้วเพิ่มลงตะกร้าที่นั่น)
 *
 * รูปอยู่ช่องบน ข้อความอยู่ช่องล่าง (ไม่มีป้ายทับรูป — BUSINESS_RULES.md ข้อ 7)
 * ปุ่ม + อยู่มุมขวาล่างคู่กับราคา พร้อมรายละเอียดย่อยใต้ชื่อ
 * ของหมด: รูปจางและบอก "หมดชั่วคราว" · เหลือน้อย: บอกจำนวนที่เหลือ
 */
export default function ProductCard({
  name,
  category,
  price,
  img,
  description,
  stockQuantity = 10,
  isAvailable = true,
  options,
}: Product) {
  const fresh = stockQuantity === FRESH_STOCK_VALUE;
  const soldOut = !isAvailable || (!fresh && stockQuantity <= 0);
  const low = !fresh && !soldOut && stockQuantity <= LOW_STOCK;
  const hasChoices = category === "cake" || optionCount(options) > 0;
  const buffet = useBuffetDining();

  // ใต้ชื่อบอกเฉพาะคำเตือน (หมด / เหลือน้อย) — ไม่บอก "ทำสด" หรือ "มีให้เลือก" ตามที่เจ้าของร้านขอ
  const warning = soldOut ? t("หมดชั่วคราว") : low ? t("เหลือ {stockQuantity} ชิ้น", { stockQuantity }) : "";

  return (
    <Link
      href={productHref(category, name)}
      className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-white text-ink transition-[transform,box-shadow] duration-300 hover:shadow-[0_16px_36px_rgba(31,26,22,0.09)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick motion-safe:hover:-translate-y-1 sm:rounded-[26px]"
    >
      <span className={cx("block aspect-[4/3] overflow-hidden bg-sand", soldOut && "opacity-45")}>
        {img && (
          // รูปสินค้ามาจากหลายโดเมน (ตั้งค่าใน admin) — ใช้ img ธรรมดา
          <img
            src={img}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
          />
        )}
      </span>
      <span className="flex flex-1 flex-col gap-1 px-3 pt-3 pb-3 sm:px-4 sm:pt-3.5 sm:pb-4">
        <span className="line-clamp-2 text-[15px] leading-snug font-semibold break-words sm:text-[17px]">{name}</span>
        {description && <span className="line-clamp-2 text-xs leading-normal text-muted sm:text-[13px]">{description}</span>}
        {warning && <span className="text-xs font-semibold text-danger">{warning}</span>}
        <span className="mt-auto flex items-center justify-between gap-2 pt-2">
          {buffet ? (
            <span className="min-w-0 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success sm:text-[13px]">
              {t("รวมในบุฟเฟต์")}
            </span>
          ) : (
            <span className="min-w-0 text-[15px] font-bold sm:text-base">
              {hasChoices ? t("เริ่ม ") : ""}
              {formatBaht(price)}
            </span>
          )}
          <span
            aria-hidden="true"
            className={cx(
              "flex size-9 flex-none items-center justify-center rounded-full transition-colors sm:size-10",
              soldOut ? "bg-line text-faint" : "bg-ink text-cream group-hover:bg-brick",
            )}
          >
            <NavIcon name="plus" size={18} />
          </span>
        </span>
      </span>
    </Link>
  );
}
