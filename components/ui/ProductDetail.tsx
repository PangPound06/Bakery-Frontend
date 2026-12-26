"use client";

import { useStoreStatus } from "@/lib/useStoreStatus";
import { useBuffetDining } from "@/lib/useOrderMode";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import NavIcon from "@/components/layout/NavIcon";
import { cartUrl } from "@/lib/cart";
import { servingUnit } from "@/lib/utils";
import { t } from "@/lib/i18n";
import ClassicCard from "@/components/ui/product-detail/ClassicCard";
import CompactCard from "@/components/ui/product-detail/CompactCard";
import {
  cakeSizeConfig,
  FRESH_MAX_QTY,
  formatPrice,
  type CakeSize,
  type Product,
  type ProductDetailView,
  type ProductOption,
} from "@/components/ui/product-detail/shared";
import { ProductDetailSkeleton } from "@/components/skeletons";
import { useLoginPrompt } from "@/components/auth/LoginPrompt";

interface ProductDetailProps {
  category: string;
  categoryIcon: string;
  categoryLabel: string;
}

const FRESH_STOCK_VALUE = 9999;
const isFreshProduct = (p: Product) => p.stockQuantity === FRESH_STOCK_VALUE;
const parseOptions = (optionsStr?: string | null): ProductOption[] => {
  if (!optionsStr) return [];
  try {
    return JSON.parse(optionsStr);
  } catch {
    return [];
  }
};

export default function ProductDetail({
  category,
  categoryIcon,
  categoryLabel,
}: ProductDetailProps) {
  const params = useParams();
  const router = useRouter();
  const login = useLoginPrompt();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [togglingFav, setTogglingFav] = useState(false);
  const [selectedOption, setSelectedOption] = useState<ProductOption | null>(
    null,
  );
  const [cakeSize, setCakeSize] = useState<CakeSize>("slice");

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
      login.ask(t("เข้าสู่ระบบก่อน เพื่อบันทึกสินค้าไว้ในรายการโปรด"));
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
  const buffet = useBuffetDining();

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
      login.ask(t("เข้าสู่ระบบก่อน เพื่อเพิ่มสินค้าลงตะกร้า — ตะกร้าผูกกับบัญชีของคุณ สั่งต่อได้ทุกเครื่อง"));
      return;
    }

    setAdding(true);
    setError("");
    try {
      // สินค้าทำสด: เช็คยอดรวมในตะกร้าก่อน — ล็อกปุ่มตั้งแต่ก่อนเช็ค กันกดรัวแล้วเพิ่มซ้ำ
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
            note: note.trim() || null,
          }),
        },
      );
      const data = await response.json();
      if (response.ok) {
        // stock ยังไม่ถูกตัดตอนใส่ตะกร้า (ตัดตอนเริ่มจ่าย) — ไม่ลดตัวเลขบนหน้านี้ ให้ตรงกับหน้าตะกร้า
        setAdded(true);
        setNote(""); // หมายเหตุเป็นของรายการที่เพิ่งเพิ่ม — ชิ้นถัดไปเริ่มว่าง
        window.dispatchEvent(new Event("cartUpdated"));
        setTimeout(() => setAdded(false), 2000);
      } else setError(data.error || t("เกิดข้อผิดพลาด"));
    } catch {
      setError(t("ไม่สามารถเชื่อมต่อ server ได้"));
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <ProductDetailSkeleton />;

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
            : buffet
              ? t("เพิ่มลงตะกร้า")
              : `${t("เพิ่มลงตะกร้า — ฿")}${formatPrice(pricePerOrder * quantity)}`;

  const view: ProductDetailView = {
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
    onSelectOption: setSelectedOption,
    cakeSize,
    onSelectCakeSize: (size) => {
      setCakeSize(size);
      setQuantity(1);
    },
    pricePerOrder,
    buffet,
    quantity,
    maxQuantity,
    setQuantity,
    error,
    isFavorite,
    togglingFav,
    onToggleFavorite: toggleFavorite,
    blockOnline,
    adding,
    added,
    needsOption,
    cannotAdd,
    addLabel,
    note,
    onNoteChange: setNote,
    onAddToCart: handleAddToCart,
    onBack: () => router.back(),
  };

  return (
    // มือถือ/iPad (ต่ำกว่า xl): การ์ดกระชับ หน้าสูงเต็มจอพอดี ที่ว่างที่เหลือยกให้รูป · จอคอม (xl): ดีไซน์เดิม
    <div className="flex min-h-svh flex-col bg-cream xl:block xl:min-h-screen">
      <div className="mx-auto w-full max-w-[34rem] px-4 pt-4 lg:pt-6 xl:max-w-6xl">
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

      <div className="flex flex-1 flex-col px-4 pt-1 pb-[calc(96px+env(safe-area-inset-bottom))] lg:pb-8 xl:hidden">
        <CompactCard {...view} />
      </div>
      <div className="hidden xl:block">
        <ClassicCard {...view} />
      </div>
      {login.dialog}
    </div>
  );
}
