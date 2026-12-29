"use client";

import { cx, QuantityStepper } from "@/components/ds";
import { t } from "@/lib/i18n";
import NoteField from "./NoteField";
import { CAKE_SIZES, cakeSizeConfig, FRESH_MAX_QTY, formatPrice, LOW_STOCK_WARNING, type ProductDetailView } from "./shared";

/**
 * การ์ดสินค้าแบบมือถือ/iPad (ต่ำกว่า xl) — รูปจัตุรัสชนขอบการ์ด เนื้อหากระชับ
 * รูปยืดกินที่ว่างที่เหลือของจอ (ไม่มีช่องว่างก่อน footer) · ข้อความไม่ทับรูป (BUSINESS_RULES.md ข้อ 7)
 * จอเตี้ย (low): รูปอยู่ซ้าย เนื้อหาอยู่ขวา — เห็นปุ่มใส่ตะกร้าโดยไม่ต้องเลื่อนผ่านรูป
 * ปุ่มที่ต้องกดสูงอย่างน้อย 44px, ตัวอักษรไม่ต่ำกว่า 11px
 */
export default function CompactCard({
  product,
  categoryIcon,
  categoryLabel,
  unit,
  fresh,
  isOutOfStock,
  isCake,
  hasOptions,
  productOptions,
  selectedOption,
  onSelectOption,
  cakeSize,
  onSelectCakeSize,
  pricePerOrder,
  buffet,
  quantity,
  maxQuantity,
  setQuantity,
  error,
  isFavorite,
  togglingFav,
  onToggleFavorite,
  added,
  cannotAdd,
  addLabel,
  note,
  onNoteChange,
  onAddToCart,
}: ProductDetailView) {
  return (
    <article className="mx-auto flex w-full max-w-lg flex-1 flex-col overflow-hidden rounded-[24px] border border-line bg-white low:max-w-3xl low:flex-none low:flex-row">
      <div className="relative aspect-square shrink-0 grow bg-sand low:aspect-auto low:w-1/3 low:grow-0 low:md:w-2/5">
        <img
          src={product.image}
          alt={product.name}
          className={cx("absolute inset-0 size-full object-cover", isOutOfStock && "opacity-45")}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-2 px-4 py-3.5 sm:px-5 low:flex-1">
        <div className="flex items-start gap-2">
          <h1 className="m-0 min-w-0 flex-1 text-[19px] font-bold break-words text-ink">{product.name}</h1>
          <button
            type="button"
            onClick={onToggleFavorite}
            disabled={togglingFav}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? t("ลบออกจากรายการโปรด") : t("เพิ่มเข้ารายการโปรด")}
            className={cx(
              "flex size-10 flex-none items-center justify-center rounded-full text-lg transition-colors disabled:opacity-50",
              isFavorite ? "bg-danger-soft" : "bg-sand hover:bg-line",
            )}
          >
            {isFavorite ? "❤️" : "🤍"}
          </button>
        </div>

        {/* ราคา + สถานะ + หมวดหมู่/ประเภท/คงเหลือ อยู่แถวเดียวกัน กวาดตาครั้งเดียวเห็นครบ */}
        <div className="flex flex-wrap items-center gap-1.5">
          {buffet ? (
            <span className="mr-1 rounded-full bg-success-soft px-2.5 py-0.5 text-sm font-semibold text-success">{t("รวมในบุฟเฟต์")}</span>
          ) : (
            <span className="mr-1 text-lg font-bold text-ink">
              {t("฿")}
              {formatPrice(pricePerOrder)}
            </span>
          )}
          <Tag tone={isOutOfStock ? "danger" : "success"}>{isOutOfStock ? t("สินค้าหมด") : t("พร้อมขาย")}</Tag>
          <Tag>
            {categoryIcon} {categoryLabel || product.category}
          </Tag>
          {product.type && <Tag>{product.type}</Tag>}
          {!fresh && !isOutOfStock && (
            <Tag tone={product.stockQuantity <= LOW_STOCK_WARNING ? "danger" : "success"}>
              {t("เหลือ {stockQuantity} ชิ้น", { stockQuantity: product.stockQuantity })}
            </Tag>
          )}
        </div>

        {product.description && <p className="m-0 line-clamp-2 text-[13px] leading-relaxed text-body">{product.description}</p>}

        {hasOptions && !isCake && (
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-1.5 p-0 text-[13px] font-semibold text-body">
              {t("🎛️ เลือกตัวเลือก")} <span className="text-error">*</span>
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {productOptions.map((o) => (
                <ChoiceButton key={o.name} selected={selectedOption?.name === o.name} onClick={() => onSelectOption(o)}>
                  <span className="text-[13px] font-semibold text-body">{o.name}</span>
                  {!buffet && (
                    <span className={cx("text-[11px]", o.extraPrice > 0 ? "font-medium text-ok" : "text-muted")}>
                      {o.extraPrice > 0 ? t("+฿{extraPrice}", { extraPrice: o.extraPrice }) : t("ราคาเดิม")}
                    </span>
                  )}
                </ChoiceButton>
              ))}
            </div>
          </fieldset>
        )}

        {isCake && (
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-1.5 p-0 text-[13px] font-semibold text-body">{t("🎂 เลือกขนาด")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {CAKE_SIZES.map((size) => {
                const cfg = cakeSizeConfig[size];
                const sizeSoldOut = !fresh && Math.floor(product.stockQuantity / cfg.deduct) <= 0;
                return (
                  <ChoiceButton key={size} selected={cakeSize === size} disabled={sizeSoldOut} onClick={() => onSelectCakeSize(size)}>
                    <span className="text-center text-[13px] font-semibold text-body">{t(cfg.label)}</span>
                    {!buffet && (
                      <span className="text-[11px] font-medium text-ok">
                        {t("฿")}
                        {formatPrice(product.price * cfg.multiplier)}
                      </span>
                    )}
                    {sizeSoldOut && <span className="text-[11px] text-muted">{t("หมด")}</span>}
                  </ChoiceButton>
                );
              })}
            </div>
          </fieldset>
        )}

        {error && <p className="m-0 rounded-xl bg-danger-soft p-2.5 text-center text-[13px] text-error">⚠️ {error}</p>}

        {/* จำนวน + ปุ่มเพิ่มลงตะกร้า แถวเดียวกัน (ปุ่มหลักสีส้มอิฐปุ่มเดียวของหน้า) */}
        <div className="mt-1 flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            {!isOutOfStock && (
              <QuantityStepper
                value={quantity}
                label={product.name}
                onDecrease={() => setQuantity(Math.max(1, quantity - 1))}
                onIncrease={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                decreaseDisabled={quantity <= 1}
                increaseDisabled={quantity >= maxQuantity}
              />
            )}
            <button
              type="button"
              onClick={onAddToCart}
              disabled={cannotAdd}
              className={cx(
                "flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors low:px-2",
                added ? "bg-ok text-white" : cannotAdd ? "cursor-not-allowed bg-line text-muted" : "bg-brick text-white hover:bg-brick-hover",
              )}
            >
              {addLabel}
            </button>
          </div>
          {!isOutOfStock && (
            <p className="m-0 text-[11px] text-muted">
              {fresh
                ? t("(สูงสุด {FRESH_MAX_QTY} {unit})", { FRESH_MAX_QTY: FRESH_MAX_QTY, unit: unit })
                : t("(สูงสุด {maxQuantity} ออเดอร์)", { maxQuantity: maxQuantity })}
            </p>
          )}
          {!isOutOfStock && (
            <div className="mt-2">
              <NoteField value={note} onChange={onNoteChange} />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

const TAG_TONES = {
  brand: "bg-warn-bg text-brick",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
} as const;

/** ป้ายข้อมูลสั้นๆ ในแถวราคา */
function Tag({ tone = "brand", children }: { tone?: keyof typeof TAG_TONES; children: React.ReactNode }) {
  return <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-semibold", TAG_TONES[tone])}>{children}</span>;
}

/** ปุ่มเลือกตัวเลือก/ขนาด — กรอบส้มอิฐเมื่อเลือกแล้ว */
function ChoiceButton({
  selected,
  disabled,
  onClick,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "flex min-h-11 flex-col items-center justify-center rounded-xl border-2 px-2 py-1.5 transition-colors",
        selected
          ? "border-brick bg-warn-bg"
          : disabled
            ? "cursor-not-allowed border-line bg-sand opacity-40"
            : "border-line hover:border-line-strong hover:bg-warn-bg/50",
      )}
    >
      {children}
    </button>
  );
}
