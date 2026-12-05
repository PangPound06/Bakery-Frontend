"use client";

import { useStoreStatus } from "@/lib/useStoreStatus";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { cx, QuantityStepper } from "@/components/ds";
import NavIcon from "@/components/layout/NavIcon";
import { cartUrl } from "@/lib/cart";
import { servingUnit } from "@/lib/utils";
import { t, dateLocale } from "@/lib/i18n";

interface ProductOption {
  name: string;
  extraPrice: number;
}

interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  image: string;
  type: string;
  description: string;
  stockQuantity: number;
  isAvailable: boolean;
  options?: string | null;
}

interface ProductDetailProps {
  category: string;
  categoryIcon: string;
  categoryLabel: string;
}

const FRESH_STOCK_VALUE = 9999;
const FRESH_MAX_QTY = 10;
const isFreshProduct = (p: Product) => p.stockQuantity === FRESH_STOCK_VALUE;
const parseOptions = (optionsStr?: string | null): ProductOption[] => {
  if (!optionsStr) return [];
  try {
    return JSON.parse(optionsStr);
  } catch {
    return [];
  }
};

// ✅ cake size config
const cakeSizeConfig = {
  slice: { label: "แบบชิ้น", deduct: 1, multiplier: 1 },
  "1lb": { label: "1 ปอนด์ (8 ชิ้น)", deduct: 8, multiplier: 8 },
  "2lb": { label: "2 ปอนด์ (16 ชิ้น)", deduct: 16, multiplier: 16 },
};

const formatPrice = (price: number) =>
  price.toLocaleString(dateLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** เหลือเท่านี้หรือน้อยกว่า = ป้ายจำนวนคงเหลือเป็นสีแดง */
const LOW_STOCK_WARNING = 5;

export default function ProductDetail({
  category,
  categoryIcon,
  categoryLabel,
}: ProductDetailProps) {
  const params = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [togglingFav, setTogglingFav] = useState(false);
  const [selectedOption, setSelectedOption] = useState<ProductOption | null>(
    null,
  );
  const [cakeSize, setCakeSize] = useState<"slice" | "1lb" | "2lb">("slice");

  // หน่วยนับตามหมวด — ใช้ทั้งใน handleAddToCart และตอนแสดงผล
  const unit = servingUnit(category);

  const checkFavorite = async (productId: number) => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const userId = user.id || user.userId;
      if (!userId) return;
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/favorites/check/${userId}/${productId}`,
      );
      if (response.ok) {
        const data = await response.json();
        setIsFavorite(data.isFavorite);
      }
    } catch {}
  };

  const toggleFavorite = async () => {
    if (!product || togglingFav) return;
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const userId = user.id || user.userId;
    if (!userId) return;
    setTogglingFav(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/favorites/toggle`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            productId: product.id,
            productName: product.name,
            productImage: product.image,
            price: product.price,
            category: product.category,
            type: product.type,
          }),
        },
      );
      const data = await response.json();
      if (data.success) setIsFavorite(data.action === "added");
    } catch (err) {
      console.error(err);
    } finally {
      setTogglingFav(false);
    }
  };

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const productName = (params.name as string).replace(/-/g, " ");
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/products/category/${category}`,
        );
        if (response.ok) {
          const data = await response.json();
          const found = data.find(
            (item: Product) =>
              item.name.toLowerCase() === productName.toLowerCase(),
          );
          if (found) {
            setProduct(found);
            checkFavorite(found.id);
          } else setError(t("ไม่พบสินค้า"));
        } else setError(t("ไม่สามารถโหลดข้อมูลได้"));
      } catch {
        setError(t("ไม่สามารถเชื่อมต่อ server ได้"));
      } finally {
        setLoading(false);
      }
    };
    if (params.name) fetchProduct();
  }, [params.name, category]);

  useEffect(() => {
    if (!product) return;
    const opts = parseOptions(product.options);
    if (opts.length === 1) setSelectedOption(opts[0]);
  }, [product]);

  const { blockOnline } = useStoreStatus();

  const handleAddToCart = async () => {
    if (!product || adding || added) return;

    const isCake = category === "cake";
    const fresh = isFreshProduct(product);

    const productOptions = parseOptions(product.options);
    if (productOptions.length > 0 && !isCake && !selectedOption) {
      setError(t("กรุณาเลือกตัวเลือกก่อนเพิ่มลงตะกร้า"));
      return;
    }
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    // ✅ เช็ค fresh product
    if (fresh) {
      const cartRes = await fetch(cartUrl(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!cartRes.ok) {
        setError(t("ไม่สามารถเช็คตะกร้าได้"));
        return;
      }
      const cartText = await cartRes.text();
      const cartData: { items?: { productId: number; quantity: number }[] } =
        cartText ? JSON.parse(cartText) : { items: [] };
      const totalInCart =
        cartData.items
          ?.filter((i) => i.productId === product.id)
          .reduce((sum, i) => sum + i.quantity, 0) ?? 0;
      if (totalInCart + quantity > 10) {
        setError(
          t("สินค้าทำสดสั่งได้รวมสูงสุด 10 {unit} (ในตะกร้ามีแล้ว {totalInCart} {unit2})", { unit: unit, totalInCart: totalInCart, unit2: unit }),
        );
        return;
      }
    }

    setAdding(true);
    setError("");
    try {
      const isCake = category === "cake";
      const sizeConfig = cakeSizeConfig[cakeSize];
      const basePrice = product.price + (selectedOption?.extraPrice ?? 0);
      const finalPrice = isCake ? basePrice * sizeConfig.multiplier : basePrice;
      const actualQuantity = isCake ? sizeConfig.deduct * quantity : quantity;
      const optionLabel = isCake
        ? `${sizeConfig.label}${selectedOption ? ` - ${selectedOption.name}` : ""}`
        : selectedOption
          ? selectedOption.name
          : null;

      const response = await fetch(
        cartUrl("/add"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            productId: product.id,
            name: product.name,
            price: finalPrice,
            category: product.category,
            image: product.image,
            quantity: actualQuantity,
            selectedOption: optionLabel,
          }),
        },
      );
      const data = await response.json();
      if (response.ok) {
        setAdded(true);
        if (!isFreshProduct(product)) {
          setProduct((prev) =>
            prev
              ? { ...prev, stockQuantity: prev.stockQuantity - actualQuantity }
              : null,
          );
        }
        window.dispatchEvent(new Event("cartUpdated"));
        setTimeout(() => setAdded(false), 2000);
      } else setError(data.error || t("เกิดข้อผิดพลาด"));
    } catch {
      setError(t("ไม่สามารถเชื่อมต่อ server ได้"));
    } finally {
      setAdding(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-12 h-12 rounded-full animate-spin"
            style={{
              borderWidth: 3,
              borderStyle: "solid",
              borderColor: "#a84a0e transparent transparent transparent",
            }}
          ></div>
          <p className="text-body text-sm font-medium">
            {t("กำลังโหลดข้อมูล...")}
          </p>
        </div>
      </div>
    );

  if (!product)
    return (
      <div className="min-h-screen bg-cream    flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">😔</div>
          <h2 className="text-2xl font-bold text-body mb-2">
            {t("ไม่พบสินค้า")}
          </h2>
          <p className="text-muted mb-6">
            {t("สินค้าที่คุณกำลังมองหาอาจถูกลบหรือไม่มีอยู่")}
          </p>
          <Link
            href={`/${category}`}
            className="px-6 py-3 bg-brick text-white rounded-full hover:bg-brick-hover transition-colors font-medium"
          >
            {t("← กลับหน้า")} {categoryLabel}
          </Link>
        </div>
      </div>
    );

  const fresh = isFreshProduct(product);
  const isOutOfStock = fresh
    ? false
    : product.stockQuantity <= 0 || !product.isAvailable;
  const productOptions = parseOptions(product.options);
  const hasOptions = productOptions.length > 0;

  // ✅ คำนวณตาม cakeSize
  const isCake = category === "cake";
  const sizeConfig = cakeSizeConfig[cakeSize];
  const pricePerOrder = isCake
    ? product.price * sizeConfig.multiplier
    : product.price + (selectedOption?.extraPrice ?? 0);
  const cakeMaxQty =
    isCake && !fresh
      ? Math.floor(product.stockQuantity / sizeConfig.deduct)
      : fresh
        ? FRESH_MAX_QTY
        : product.stockQuantity;
  const maxQuantity = cakeMaxQty;
  const needsOption = hasOptions && !isCake && !selectedOption;
  const cannotAdd = blockOnline || adding || added || isOutOfStock || needsOption;
  const addLabel = blockOnline
    ? t("ปิดรับออเดอร์ออนไลน์ชั่วคราว")
    : adding
      ? t("กำลังเพิ่ม...")
      : added
        ? t("เพิ่มลงตะกร้าแล้ว!")
        : isOutOfStock
          ? t("สินค้าหมด")
          : needsOption
            ? t("กรุณาเลือกตัวเลือกก่อน")
            : `${t("เพิ่มลงตะกร้า — ฿")}${formatPrice(pricePerOrder * quantity)}`;

  return (
    // มือถือ/iPad: ทั้งหน้าสูงเต็มจอพอดี ที่ว่างที่เหลือยกให้รูปสินค้า (ไม่มีช่องว่างก่อน footer)
    <div className="flex min-h-svh flex-col bg-cream lg:block lg:min-h-screen">
      <div className="mx-auto w-full max-w-6xl px-4 pt-4 lg:pt-6">
        {/* มือถือ/iPad: ปุ่มย้อนกลับไปหมวดของสินค้า · จอคอม: breadcrumb แบบเดิม */}
        <Link
          href={`/menu?cat=${encodeURIComponent(category)}`}
          className="-ml-2.5 inline-flex min-h-11 items-center gap-0.5 pr-2 text-[15px] font-semibold text-ink hover:text-brick xl:hidden"
        >
          <NavIcon name="back" size={24} className="-translate-y-px" />
          {categoryLabel || t("เมนู")}
        </Link>
        <nav className="hidden items-center gap-2 text-sm text-muted xl:flex">
          <Link href="/" className="hover:text-brick transition-colors">
            {t("หน้าหลัก")}
          </Link>
          <span>/</span>
          <Link
            href={`/${category}`}
            className="hover:text-brick transition-colors"
          >
            {categoryIcon} {categoryLabel}
          </Link>
          <span>/</span>
          <span className="text-body font-medium">{product.name}</span>
        </nav>
      </div>

      {/* การ์ดเดียวจบ: รูปสี่เหลี่ยมจัตุรัส (ยืดสูงขึ้นถ้าจอยังมีที่ว่าง) ข้อมูลเป็นป้ายเล็ก จำนวนกับปุ่มเพิ่มอยู่แถวเดียวกัน
          เว้นที่ด้านล่างเท่าแถบเมนูลอย (AppNav) · จอใหญ่ (lg) รูปซ้าย ข้อมูลขวา · ข้อความไม่ทับรูป (BUSINESS_RULES.md ข้อ 7) */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-1 pb-[calc(96px+env(safe-area-inset-bottom))] lg:py-8">
        <article className="flex flex-1 flex-col overflow-hidden rounded-[24px] border border-line bg-white lg:grid lg:grid-cols-2 lg:rounded-[32px]">
          {/* มือถือ: รูปจัตุรัสไม่เกิน 300px วางกลางการ์ด · จอใหญ่: รูปเต็มครึ่งซ้าย */}
          <div className="flex shrink-0 grow items-center justify-center px-4 pt-4 sm:px-6 sm:pt-6 lg:relative lg:min-h-[480px] lg:bg-sand lg:p-0">
            <img
              src={product.image}
              alt={product.name}
              className={cx(
                "aspect-square w-full max-w-[300px] rounded-2xl bg-sand object-cover lg:absolute lg:inset-0 lg:size-full lg:max-w-none lg:rounded-none",
                isOutOfStock && "opacity-45",
              )}
            />
          </div>

          <div className="flex flex-col gap-3 p-4 sm:p-6 lg:gap-5 lg:p-10">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="m-0 text-[22px] font-bold break-words text-ink sm:text-3xl lg:text-[40px]">{product.name}</h1>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="text-xl font-bold text-ink lg:text-3xl">
                    {t("฿")}
                    {formatPrice(pricePerOrder)}
                  </span>
                  {selectedOption?.extraPrice ? (
                    <span className="text-sm text-ok">{t("+฿{extraPrice}", { extraPrice: selectedOption.extraPrice })}</span>
                  ) : null}
                  <span
                    className={cx(
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                      isOutOfStock ? "bg-danger-soft text-danger" : "bg-success-soft text-success",
                    )}
                  >
                    {isOutOfStock ? t("สินค้าหมด") : t("พร้อมขาย")}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleFavorite}
                disabled={togglingFav}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? t("ลบออกจากรายการโปรด") : t("เพิ่มเข้ารายการโปรด")}
                className={cx(
                  "flex size-11 flex-none items-center justify-center rounded-full text-xl transition-colors disabled:opacity-50",
                  isFavorite ? "bg-danger-soft" : "bg-sand hover:bg-line",
                )}
              >
                {isFavorite ? "❤️" : "🤍"}
              </button>
            </div>

            {product.description && (
              <p className="m-0 line-clamp-2 text-sm leading-relaxed text-body lg:line-clamp-none lg:text-base">
                {product.description}
              </p>
            )}

            <ul aria-label={t("ข้อมูลสินค้า")} className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-xs font-semibold">
              <li className="rounded-full bg-warn-bg px-2.5 py-1 text-brick">
                {categoryIcon} {categoryLabel || product.category}
              </li>
              {product.type && <li className="rounded-full bg-warn-bg px-2.5 py-1 text-brick">{product.type}</li>}
              {!fresh && !isOutOfStock && (
                <li
                  className={cx(
                    "rounded-full px-2.5 py-1",
                    product.stockQuantity <= LOW_STOCK_WARNING ? "bg-danger-soft text-danger" : "bg-success-soft text-success",
                  )}
                >
                  {t("เหลือ {stockQuantity} ชิ้น", { stockQuantity: product.stockQuantity })}
                </li>
              )}
            </ul>

            {hasOptions && !isCake && (
              <fieldset className="m-0 border-0 p-0">
                <legend className="mb-2 p-0 text-sm font-semibold text-body">
                  {t("🎛️ เลือกตัวเลือก")} <span className="text-error">*</span>
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {productOptions.map((o) => (
                    <ChoiceButton key={o.name} selected={selectedOption?.name === o.name} onClick={() => setSelectedOption(o)}>
                      <span className="text-sm font-semibold text-body">{o.name}</span>
                      <span className={cx("text-xs", o.extraPrice > 0 ? "font-medium text-ok" : "text-muted")}>
                        {o.extraPrice > 0 ? t("+฿{extraPrice}", { extraPrice: o.extraPrice }) : t("ราคาเดิม")}
                      </span>
                    </ChoiceButton>
                  ))}
                </div>
              </fieldset>
            )}

            {isCake && (
              <fieldset className="m-0 border-0 p-0">
                <legend className="mb-2 p-0 text-sm font-semibold text-body">{t("🎂 เลือกขนาด")}</legend>
                <div className="grid grid-cols-3 gap-2">
                  {(["slice", "1lb", "2lb"] as const).map((size) => {
                    const cfg = cakeSizeConfig[size];
                    const maxForSize = fresh ? FRESH_MAX_QTY : Math.floor(product.stockQuantity / cfg.deduct);
                    const sizeSoldOut = !fresh && maxForSize <= 0;
                    return (
                      <ChoiceButton
                        key={size}
                        selected={cakeSize === size}
                        disabled={sizeSoldOut}
                        onClick={() => {
                          setCakeSize(size);
                          setQuantity(1);
                        }}
                      >
                        <span className="text-center text-sm font-semibold text-body">{t(cfg.label)}</span>
                        <span className="text-xs font-medium text-ok">
                          {t("฿")}
                          {formatPrice(product.price * cfg.multiplier)}
                        </span>
                        {sizeSoldOut && <span className="text-[11px] text-muted">{t("หมด")}</span>}
                      </ChoiceButton>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {error && <p className="m-0 rounded-xl bg-danger-soft p-3 text-center text-sm text-error">⚠️ {error}</p>}

            {/* จำนวน + ปุ่มเพิ่มลงตะกร้า แถวเดียวกัน (ปุ่มหลักสีส้มอิฐปุ่มเดียวของหน้า) */}
            <div className="mt-auto flex flex-col gap-1.5 pt-1">
              <div className="flex items-center gap-3">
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
                  onClick={handleAddToCart}
                  disabled={cannotAdd}
                  className={cx(
                    "flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors sm:text-base",
                    added ? "bg-ok text-white" : cannotAdd ? "cursor-not-allowed bg-line text-muted" : "bg-brick text-white hover:bg-brick-hover",
                  )}
                >
                  {addLabel}
                </button>
              </div>
              {!isOutOfStock && (
                <p className="m-0 text-xs text-muted">
                  {fresh
                    ? t("(สูงสุด {FRESH_MAX_QTY} {unit})", { FRESH_MAX_QTY: FRESH_MAX_QTY, unit: unit })
                    : t("(สูงสุด {maxQuantity} ออเดอร์)", { maxQuantity: maxQuantity })}
                </p>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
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
        "flex flex-col items-center justify-center rounded-xl border-2 px-2 py-2 transition-colors",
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
