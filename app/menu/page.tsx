"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cx, SkeletonRegion } from "@/components/ds";
import { ABOVE_APP_NAV } from "@/components/layout/AppNav";
import NavIcon from "@/components/layout/NavIcon";
import { useCartCount } from "@/components/layout/useCartCount";
import ProductCard from "@/components/ui/ProductCard";
import { CART_PAGE } from "@/lib/cart";
import { formatBaht } from "@/lib/dineIn";
import { readQueryParam } from "@/lib/queryParam";
import { useOrderMode } from "@/lib/useOrderMode";
import type { ApiProduct } from "@/types/product";
import { t } from "@/lib/i18n";
import { HomeSkeleton, MenuSkeleton, ProductGridSkeleton } from "@/components/skeletons";
import { DESKTOP_QUERY, useMediaQuery } from "@/lib/useMediaQuery";

interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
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
  options?: string | null;
}

// รูป hero ประจำแต่ละหมวด (อยู่ใน public/images/hero/)
const HERO_IMAGES: Record<string, string> = {
  bakery: "/images/hero/Bakery.jpg",
  cake: "/images/hero/Cake.jpg",
  drink: "/images/hero/Drink.jpg",
  food: "/images/hero/Food.jpg",
  appetizer: "/images/hero/Appetizer.jpg",
};

// เรื่องเล่า/ที่มาประจำแต่ละหมวด (ชุดเดียวกับหน้าหมวดหมู่)
const CATEGORY_STORY: Record<
  string,
  {
    tagline: string;
    title: string;
    body: string;
    highlight: string;
    highlightBody: string;
  }
> = {
  bakery: {
    tagline: "FRESHLY BAKED",
    title: "อบสดใหม่ทุกเช้า ด้วยมือ",
    body: "ขนมปังและเพสตรีทุกชิ้นของเรานวด พัก และอบใหม่ทุกเช้า คัดแป้งและเนยคุณภาพ เพื่อกลิ่นหอมและเนื้อสัมผัสที่ดีที่สุดในทุกคำ",
    highlight: "เพราะขนมปังที่ดี เริ่มจากความใส่ใจตั้งแต่ก้อนแป้ง",
    highlightBody: "ไม่มีทางลัด มีแต่เวลาและความตั้งใจ",
  },
  cake: {
    tagline: "MADE TO CELEBRATE",
    title: "เค้กสำหรับทุกช่วงเวลาพิเศษ",
    body: "ตั้งแต่เลเยอร์เค้กเนื้อนุ่มไปจนถึงชีสเค้กเนียนละมุน เรารังสรรค์ทุกชิ้นให้สวยและอร่อยสมการเฉลิมฉลอง ไม่ว่าจะวันเกิด วันครบรอบ หรือวันธรรมดาที่อยากให้พิเศษ",
    highlight: "ทุกชิ้นคือความสุขที่ตัดแบ่งกันได้",
    highlightBody: "หวานกำลังดี สวยกำลังงาม",
  },
  drink: {
    tagline: "SIP & RELAX",
    title: "เครื่องดื่มที่ใช่ ในทุกอารมณ์",
    body: "ตั้งแต่กาแฟคั่วสด ชาหอมกลมกล่อม ไปจนถึงเครื่องดื่มเย็นชื่นใจ เราคัดเมล็ดและวัตถุดิบอย่างพิถีพิถัน เพื่อจิบแรกที่ลงตัวและจิบสุดท้ายที่ยังประทับใจ",
    highlight: "ช้าลงสักครู่ แล้วดื่มด่ำกับแก้วโปรดของคุณ",
    highlightBody: "ทุกแก้วชงสดเพื่อคุณ",
  },
  food: {
    tagline: "REAL, HEARTY FOOD",
    title: "อิ่มอร่อย ด้วยวัตถุดิบคัดสรร",
    body: "จานอาหารของเราปรุงจากวัตถุดิบสดใหม่ คัดเลือกอย่างตั้งใจ ตั้งแต่จานเบาๆ ไปจนถึงมื้อเต็มอิ่ม เพื่อความอร่อยที่จริงใจในทุกคำ",
    highlight: "อาหารดีๆ ทำให้ทุกวันดีขึ้น",
    highlightBody: "สดใหม่ ปรุงเมื่อสั่ง",
  },
  appetizer: {
    tagline: "SHARE THE JOY",
    title: "ของทานเล่น ที่แชร์กันได้ทั้งโต๊ะ",
    body: "ของว่างกรอบนอกนุ่มใน เสิร์ฟร้อนๆ พร้อมซอสเด็ด เหมาะกับการแบ่งปันความอร่อยกับคนที่คุณรักในทุกช่วงเวลาดีๆ",
    highlight: "ความอร่อยยิ่งแชร์ ยิ่งสนุก",
    highlightBody: "เสิร์ฟร้อน อร่อยทันที",
  },
};

const toProduct = (item: ApiProduct): Product => ({
  id: item.id,
  name: item.name,
  type: item.type || "Other",
  category: item.category,
  price: item.price,
  img: item.image,
  description: item.description,
  stockQuantity: item.stockQuantity,
  isAvailable: item.isAvailable,
  options: item.options,
});

export default function MenuPage() {
  const router = useRouter();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  useEffect(() => {
    if (isDesktop) router.replace("/");
  }, [isDesktop, router]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [selectedType, setSelectedType] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  // ค้นหาข้ามทุกหมวด — มีคำค้นอยู่ = แสดงผลค้นหาแทนหมวดที่เลือก
  // ค่าเริ่มจากลิงก์ /menu?q=… (หน้าแรกส่งมา) — อ่านครั้งเดียว ตอน hydrate หน้านี้ยังแสดงตัวโหลดอยู่ จึงไม่ต่างจาก server
  const [query, setQuery] = useState(() => readQueryParam("q"));
  const [allProducts, setAllProducts] = useState<Product[] | null>(null);
  const mode = useOrderMode();
  const cart = useCartCount(mode, "menu");

  // โหลดหมวดหมู่ แล้วเลือกอันแรกเป็นค่าเริ่มต้น
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/categories/active`,
        );
        if (res.ok) {
          const data: Category[] = await res.json();
          setCategories(data);
          const wanted = readQueryParam("cat");
          const start = data.find((c) => c.slug === wanted) ?? data[0];
          if (start) setSelectedSlug(start.slug);
          else setLoading(false);
        } else {
          setLoading(false);
        }
      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    };
    fetchCategories();
  }, []);

  // โหลดสินค้าตามหมวดหมู่ที่เลือก
  const fetchProducts = async (slug: string) => {
    if (!slug) return;
    setLoadingProducts(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/products/category/${slug}`,
      );
      if (res.ok) {
        const data: ApiProduct[] = await res.json();
        setProducts(data.map(toProduct));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingProducts(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedSlug) {
      setSelectedType("All");
      fetchProducts(selectedSlug);
    }
  }, [selectedSlug]);

  // โหลดสินค้าทุกหมวดครั้งเดียวเมื่อเริ่มค้นหา
  const searching = query.trim() !== "";
  useEffect(() => {
    if (!searching || allProducts) return;
    let cancelled = false;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/products`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: ApiProduct[]) => {
        if (!cancelled) setAllProducts(data.map(toProduct));
      })
      .catch(() => {
        if (!cancelled) setAllProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [searching, allProducts]);

  const q = query.trim().toLowerCase();
  const searchResults = searching
    ? (allProducts ?? []).filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
    : [];

  const story = CATEGORY_STORY[selectedSlug];
  const heroImage = HERO_IMAGES[selectedSlug];
  const displayName =
    categories.find((c) => c.slug === selectedSlug)?.name || selectedSlug;
  // ประเภทย่อยในหมวด (All + type ที่มีจริง)
  const types = [
    "All",
    ...new Set(products.map((p) => p.type).filter(Boolean)),
  ];
  const filtered = searching
    ? searchResults
    : selectedType === "All"
      ? products
      : products.filter((p) => p.type === selectedType);
  const listLoading = searching ? allProducts === null : loadingProducts;

  // จอคอมไม่มีหน้าเมนู (BUSINESS_RULES.md ข้อ 7) — ลิงก์เก่า/พิมพ์ URL เองก็พากลับหน้าแรก
  if (isDesktop) return <HomeSkeleton />;
  if (loading) return <MenuSkeleton />;

  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      <main className="mx-auto max-w-[1240px] px-5 pt-8 pb-44 sm:px-6 lg:pt-14 lg:pb-28">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4 lg:mb-6">
          <div className="min-w-0">
            <p className="m-0 mb-1 text-[13px] text-muted sm:mb-2 sm:text-sm">
              {listLoading ? t("กำลังโหลด…") : t("{length} รายการ", { length: filtered.length })}
            </p>
            <h1 className="m-0 font-display text-[30px] leading-snug font-bold break-words sm:text-[48px] xl:text-[64px]">
              {searching ? t("ค้นหา “{v0}”", { v0: query.trim() }) : displayName || t("เมนู")}
            </h1>
          </div>
        </div>

        <label className="mb-4 flex h-12 max-w-xl items-center gap-2.5 rounded-full bg-sand px-4 text-muted">
          <NavIcon name="search" size={18} />
          <span className="sr-only">{t("ค้นหาเมนูทุกหมวด")}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("ค้นหาเค้ก ขนมปัง เครื่องดื่ม…")}
            className="min-w-0 flex-1 border-0 bg-transparent text-base text-ink placeholder:text-faint focus:outline-none"
          />
        </label>

        {/* ตัวกรอง 2 ชั้น ออกแบบให้ต่างกันชัด: หมวดหมู่ = แท็บใหญ่ทรงแคปซูลมีไอคอน สีดำเมื่อเลือก
            ประเภท = ชิปเล็กทรงเหลี่ยมมน สีส้มอิฐเมื่อเลือก · มีหัวข้อกำกับทั้งสองแถว
            ทั้งสองแถวเป็นแถวเดียวเลื่อนซ้ายขวา ไม่ตัดขึ้นบรรทัดใหม่ (แถวไม่เบี้ยวไม่ว่าแต่ละหมวดมีกี่ประเภท) */}
        <div className="mb-6 flex flex-col gap-3">
          <FilterRow label={t("หมวดหมู่")}>
            <div role="tablist" aria-label={t("หมวดหมู่")} className={cx(SCROLL_ROW, "gap-2")}>
              {categories.map((cat) => {
                const active = !searching && cat.slug === selectedSlug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setQuery("");
                      setSelectedSlug(cat.slug);
                    }}
                    className={cx(
                      "flex min-h-11 flex-none items-center gap-1.5 rounded-full border-[1.5px] pr-5 pl-4 text-[15px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick",
                      active ? "border-ink bg-ink text-cream" : "border-line bg-white text-ink hover:border-line-strong",
                    )}
                  >
                    {cat.icon && <span aria-hidden="true">{cat.icon}</span>}
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </FilterRow>

          {!searching && types.length > 2 && (
            <FilterRow label={t("ประเภท")}>
              <div role="radiogroup" aria-label={t("ประเภท")} className={cx(SCROLL_ROW, "gap-1.5")}>
                {types.map((tp) => {
                  const active = selectedType === tp;
                  return (
                    <button
                      key={tp}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedType(tp)}
                      className={cx(
                        "min-h-9 flex-none rounded-lg border px-3 text-[13px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick",
                        active ? "border-brick bg-warn-soft font-semibold text-brick" : "border-transparent bg-sand text-body hover:border-line-strong",
                      )}
                    >
                      {tp === "All" ? t("ทั้งหมด") : tp}
                    </button>
                  );
                })}
              </div>
            </FilterRow>
          )}
        </div>

        {listLoading ? (
          <SkeletonRegion>
            <ProductGridSkeleton />
          </SkeletonRegion>
        ) : filtered.length === 0 ? (
          <p className="rounded-[28px] border-[1.5px] border-dashed border-line-strong px-6 py-16 text-center text-muted">
            {searching ? t("ไม่พบเมนู “{v0}” ลองคำอื่น", { v0: query.trim() }) : t("ยังไม่มีเมนูในหมวดนี้")}
          </p>
        ) : (
          <div
            key={searching ? "search" : `${selectedSlug}-${selectedType}`}
            className="grid grid-cols-2 gap-3 motion-safe:animate-rise sm:gap-4 md:grid-cols-3 xl:grid-cols-[repeat(auto-fill,minmax(260px,1fr))] xl:gap-6"
          >
            {filtered.map((p) => (
              <ProductCard key={p.id} {...p} />
            ))}
          </div>
        )}
      </main>

      {/* แถบสรุปตะกร้า — มือถือ/iPad แนวตั้ง ลอยเหนือแถบนำทาง (มีของในตะกร้าเท่านั้น) */}
      {cart.items > 0 && (
        <Link
          href={CART_PAGE[mode]}
          className={cx(
            ABOVE_APP_NAV,
            "flex min-h-[52px] items-center justify-between gap-3 rounded-full bg-brick py-2 pr-2 pl-5 font-semibold text-white shadow-[0_10px_24px_rgba(168,74,14,0.28)] hover:bg-brick-hover",
          )}
        >
          <span>
            {cart.items} {t("ชิ้น ·")} {formatBaht(cart.total)}
          </span>
          <span className="flex min-h-9 items-center gap-1 rounded-full bg-white/15 px-4 text-sm">
            {t("ดูตะกร้า")} <NavIcon name="chev" size={16} />
          </span>
        </Link>
      )}

      {/* ── ที่มาของหมวดที่เลือก ── */}
      {!searching && story && (
        <section className="bg-white">
          <div className="mx-auto grid max-w-[1240px] items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:py-20">
            <div className="order-2 lg:order-1">
              <p className="m-0 mb-4 text-sm tracking-[0.3em] text-brick uppercase">{t(story.tagline)}</p>
              <h2 className="m-0 mb-5 font-display text-3xl leading-tight font-bold sm:text-5xl">{t(story.title)}</h2>
              <p className="m-0 max-w-xl text-base leading-relaxed text-subtle sm:text-lg">{t(story.body)}</p>
              <p className="m-0 mt-8 font-display text-xl font-bold sm:text-2xl">{t(story.highlight)}</p>
              <p className="m-0 mt-2 text-sm text-muted">{t(story.highlightBody)}</p>
            </div>
            <div className="relative order-1 h-60 overflow-hidden rounded-[32px] bg-sand sm:h-80 lg:order-2 lg:h-[460px]">
              {heroImage && <img src={heroImage} alt={displayName} className="size-full object-cover" />}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

/** แถวเดียวเลื่อนซ้ายขวา ซ่อนแถบเลื่อน — มือถือให้ล้นชนขอบจอเพื่อบอกว่ายังเลื่อนต่อได้ */
const SCROLL_ROW =
  "-mx-4 flex overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden";

/** แถวตัวกรองพร้อมหัวข้อเล็กกำกับ เพื่อให้รู้ว่าแถวนี้เลือกอะไร */
function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p aria-hidden="true" className="m-0 mb-1.5 text-xs font-semibold tracking-wide text-muted">
        {label}
      </p>
      {children}
    </div>
  );
}
