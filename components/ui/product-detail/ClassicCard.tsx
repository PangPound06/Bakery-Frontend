"use client";

import { t } from "@/lib/i18n";
import NoteField from "./NoteField";
import { CAKE_SIZES, cakeSizeConfig, FRESH_MAX_QTY, formatPrice, type ProductDetailView } from "./shared";

/**
 * การ์ดสินค้าแบบจอคอม/แล็ปท็อป (xl ขึ้นไป) — ดีไซน์เดิมก่อนปรับ UI มือถือ ตั้งใจคงไว้ตามเดิม
 * (BUSINESS_RULES.md ข้อ 7: xl ใช้ดีไซน์เดิม)
 */
export default function ClassicCard({
  product,
  categoryIcon,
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
  blockOnline,
  adding,
  added,
  note,
  onNoteChange,
  onAddToCart,
  onBack,
}: ProductDetailView) {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="bg-white rounded-[32px] border border-line overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
          <div className="relative">
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-[400px] lg:h-full object-cover"
            />
            {isOutOfStock && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="bg-error text-white px-6 py-3 rounded-xl text-xl font-bold">
                  {t("สินค้าหมด")}
                </span>
              </div>
            )}
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              <span className="bg-brick text-white px-4 py-1.5 rounded-full text-sm font-semibold shadow-lg">
                {product.type}
              </span>
              <span className="bg-white/90 backdrop-blur text-body px-4 py-1.5 rounded-full text-sm font-semibold shadow-lg">
                {categoryIcon} {product.category}
              </span>
            </div>
            {!fresh &&
              product.stockQuantity > 0 &&
              product.stockQuantity <= 5 && (
                <div className="absolute top-4 right-4">
                  <span className="bg-error text-white px-4 py-1.5 rounded-full text-sm font-bold shadow-lg animate-pulse">
                    {t("เหลือ")} {product.stockQuantity} {t("ชิ้น!")}
                  </span>
                </div>
              )}
          </div>

          <div className="p-8 lg:p-10 flex flex-col">
            <h1 className="font-display text-3xl lg:text-[40px] leading-tight font-bold text-ink mb-3">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 mb-6">
              {buffet ? (
                <span className="rounded-full bg-success-soft px-4 py-1.5 text-lg font-semibold text-success">{t("รวมในบุฟเฟต์")}</span>
              ) : (
                <span className="text-3xl font-bold text-ink">
                  {t("฿")}{formatPrice(pricePerOrder)}
                  {selectedOption?.extraPrice ? (
                    <span className="text-lg text-ok ml-1">
                      {t("(+฿")}{selectedOption.extraPrice})
                    </span>
                  ) : null}
                </span>
              )}
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${isOutOfStock ? "bg-danger-soft text-danger" : "bg-success-soft text-success"}`}
              >
                {isOutOfStock ? t("สินค้าหมด") : t("พร้อมขาย")}
              </span>
              <button
                onClick={onToggleFavorite}
                disabled={togglingFav}
                className={`ml-auto w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md ${isFavorite ? "bg-danger-soft hover:bg-danger-soft" : "bg-sand hover:bg-sand"} disabled:opacity-50`}
                title={
                  isFavorite ? t("ลบออกจากรายการโปรด") : t("เพิ่มเข้ารายการโปรด")
                }
              >
                <span className="text-2xl">{isFavorite ? "❤️" : "🤍"}</span>
              </button>
            </div>

            <div className="mb-6">
              <h3 className="text-lg font-semibold text-body mb-2">
                {t("📝 รายละเอียดสินค้า")}
              </h3>
              <p className="text-ink leading-relaxed">
                {product.description || t("ไม่มีรายละเอียดเพิ่มเติม")}
              </p>
            </div>

            {/* ✅ ซ่อน Options selector ถ้าเป็น Cake */}
            {hasOptions && !isCake && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-body mb-3">
                  {t("🎛️ เลือกตัวเลือก")} <span className="text-error">*</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {productOptions.map((o) => (
                    <button
                      key={o.name}
                      type="button"
                      onClick={() => onSelectOption(o)}
                      className={`flex flex-col items-center justify-center px-3 py-3 rounded-xl border-2 transition-all ${selectedOption?.name === o.name ? "border-brick bg-warn-bg" : "border-line hover:border-line-strong hover:bg-warn-bg/50"}`}
                    >
                      <span className="font-semibold text-body text-sm">
                        {o.name}
                      </span>
                      {!buffet && (
                        <span
                          className={`text-xs mt-0.5 ${o.extraPrice > 0 ? "text-ok font-medium" : "text-muted"}`}
                        >
                          {o.extraPrice > 0 ? t("+฿{extraPrice}", { extraPrice: o.extraPrice }) : t("ราคาเดิม")}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {!selectedOption && (
                  <p className="text-xs text-brick mt-2">
                    {t("⚠️ กรุณาเลือกตัวเลือกก่อนสั่ง")}
                  </p>
                )}
              </div>
            )}

            {/* ✅ เลือกขนาดเค้ก — เฉพาะ category cake */}
            {isCake && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-body mb-3">
                  {t("🎂 เลือกขนาด")}
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {CAKE_SIZES.map((size) => {
                    const cfg = cakeSizeConfig[size];
                    const maxForSize = fresh
                      ? FRESH_MAX_QTY
                      : Math.floor(product.stockQuantity / cfg.deduct);
                    const outOfStock = !fresh && maxForSize <= 0;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => onSelectCakeSize(size)}
                        disabled={outOfStock}
                        className={`flex flex-col items-center justify-center px-3 py-3 rounded-xl border-2 transition-all ${
                          cakeSize === size
                            ? "border-brick bg-warn-bg"
                            : outOfStock
                              ? "border-line bg-sand opacity-40 cursor-not-allowed"
                              : "border-line hover:border-line-strong hover:bg-warn-bg/50"
                        }`}
                      >
                        <span className="font-semibold text-body text-sm text-center leading-tight">
                          {t(cfg.label)}
                        </span>
                        {!buffet && (
                          <span className="text-xs text-ok font-medium mt-0.5">
                            {t("฿")}{formatPrice(product.price * cfg.multiplier)}
                          </span>
                        )}
                        {!fresh && (
                          <span className="text-[10px] text-muted mt-0.5">
                            {outOfStock
                              ? t("หมด")
                              : t("สั่งได้ {maxForSize} ออเดอร์", { maxForSize: maxForSize })}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-warn-bg rounded-xl p-4 text-center">
                <p className="text-sm text-muted mb-1">{t("หมวดหมู่")}</p>
                <p className="font-semibold text-brick capitalize">
                  {categoryIcon} {product.category}
                </p>
              </div>
              <div className="bg-warn-bg rounded-xl p-4 text-center">
                <p className="text-sm text-muted mb-1">{t("ประเภท")}</p>
                <p className="font-semibold text-brick">{product.type}</p>
              </div>
              <div className="bg-warn-bg rounded-xl p-4 text-center">
                <p className="text-sm text-muted mb-1">{t("คงเหลือ")}</p>
                {fresh ? (
                  <p className="font-semibold text-ok">{t("🍽️ ทำสด")}</p>
                ) : (
                  <p
                    className={`font-semibold ${product.stockQuantity <= 5 ? "text-error" : "text-ok"}`}
                  >
                    {product.stockQuantity} {t("ชิ้น")}
                  </p>
                )}
              </div>
              <div className="bg-warn-bg rounded-xl p-4 text-center">
                <p className="text-sm text-muted mb-1">{t("สถานะ")}</p>
                <p
                  className={`font-semibold ${isOutOfStock ? "text-error" : "text-ok"}`}
                >
                  {isOutOfStock ? t("❌ หมด") : t("✅ พร้อมขาย")}
                </p>
              </div>
            </div>

            <div className="mt-auto">
              {error && (
                <div className="mb-4 p-3 bg-danger-soft text-error rounded-xl text-center text-sm">
                  ⚠️ {error}
                </div>
              )}

              {!isOutOfStock && (
                <div className="flex items-center gap-4 mb-4">
                  <span className="text-body font-medium">{t("จำนวน:")}</span>
                  <div className="flex items-center border-2 border-line-strong rounded-xl overflow-hidden">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-4 py-2 bg-warn-bg hover:bg-warn-soft text-body font-bold text-lg transition-colors"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      value={quantity}
                      min={1}
                      max={maxQuantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (!isNaN(val))
                          setQuantity(
                            Math.min(maxQuantity, Math.max(1, val)),
                          );
                      }}
                      className="w-16 py-2 font-bold text-body text-center focus:outline-none bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      onClick={() =>
                        setQuantity(Math.min(maxQuantity, quantity + 1))
                      }
                      className="px-4 py-2 bg-warn-bg hover:bg-warn-soft text-body font-bold text-lg transition-colors"
                    >
                      +
                    </button>
                  </div>
                  {/* ✅ ใช้ unit จาก component scope */}
                  <span className="text-sm text-muted">
                    {fresh
                      ? t("(สูงสุด {FRESH_MAX_QTY} {unit})", { FRESH_MAX_QTY: FRESH_MAX_QTY, unit: unit })
                      : t("(สูงสุด {maxQuantity} ออเดอร์)", { maxQuantity: maxQuantity })}
                  </span>
                </div>
              )}

              <button
                onClick={onAddToCart}
                disabled={
                  blockOnline ||
                  adding ||
                  added ||
                  isOutOfStock ||
                  (hasOptions && !isCake && !selectedOption)
                }
                className={`w-full min-h-14 rounded-full font-semibold text-[17px] transition-all duration-200 flex items-center justify-center gap-3 ${
                  added
                    ? "bg-ok text-white"
                    : blockOnline ||
                        adding ||
                        isOutOfStock ||
                        (hasOptions && !isCake && !selectedOption)
                      ? "bg-line text-muted cursor-not-allowed"
                      : "bg-brick hover:bg-brick-hover text-white"
                }`}
              >
                {blockOnline ? (
                  <span>{t("ปิดรับออเดอร์ออนไลน์ชั่วคราว")}</span>
                ) : adding ? (
                  <>
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                    <span>{t("กำลังเพิ่ม...")}</span>
                  </>
                ) : added ? (
                  <>
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span>{t("เพิ่มลงตะกร้าแล้ว!")}</span>
                  </>
                ) : isOutOfStock ? (
                  <span>{t("สินค้าหมด")}</span>
                ) : hasOptions && !isCake && !selectedOption ? (
                  <span>{t("กรุณาเลือกตัวเลือกก่อน")}</span>
                ) : (
                  <>
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                    <span>
                      {buffet ? t("เพิ่มลงตะกร้า") : <>{t("เพิ่มลงตะกร้า — ฿")}{formatPrice(pricePerOrder * quantity)}</>}
                    </span>
                  </>
                )}
              </button>

              {!isOutOfStock && (
                <div className="mt-4">
                  <NoteField value={note} onChange={onNoteChange} />
                </div>
              )}

              <button
                onClick={onBack}
                className="w-full mt-3 min-h-12 rounded-full font-semibold text-ink border-[1.5px] border-ink hover:bg-ink/5 transition-colors"
              >
                {t("← ย้อนกลับ")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
