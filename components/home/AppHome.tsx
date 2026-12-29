"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import NavIcon from "@/components/layout/NavIcon";
import ProductCard, { productHref } from "@/components/ui/ProductCard";
import { authHeaders, getToken } from "@/lib/auth";
import { displayNameOf, useStoredUser } from "@/lib/useStoredUser";
import { BUFFET_MINUTES, BUFFET_PRICE_PER_PERSON, formatBaht, MAX_BUFFET_PAX } from "@/lib/dineIn";
import type { Category, Product } from "@/types/product";
import HomeCarousel, { type Slide } from "./HomeCarousel";
import { t } from "@/lib/i18n";
import NotificationBell from "@/components/notifications/NotificationBell";
import { useOrderChoice, type OrderChoice } from "@/lib/orderChoice";

const HERO = {
  food: "/images/hero/Food.jpg",
  cake: "/images/hero/Cake.jpg",
};

/** ออเดอร์ล่าสุดที่ใช้หา "สั่งอีกครั้ง" (โหลดรายละเอียดทีละใบ จึงจำกัดไว้) */
const REORDER_ORDERS = 3;
const REORDER_LIMIT = 6;
const SEARCH_LIMIT = 6;

/**
 * สินค้าที่ลูกค้าเคยสั่ง (จากออเดอร์ที่จ่ายแล้ว 3 ใบล่าสุด) จับคู่กับสินค้าที่ยังขายอยู่
 * ไม่ได้ login หรือโหลดไม่ได้ = ไม่แสดงส่วนนี้
 */
function useReorder(products: Product[]) {
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    const token = getToken();
    let email = "";
    try {
      email = (JSON.parse(localStorage.getItem("user") || "{}") as { email?: string }).email ?? "";
    } catch {
      /* ไม่มีข้อมูลผู้ใช้ */
    }
    if (!token || !email) return;
    let cancelled = false;
    const api = process.env.NEXT_PUBLIC_API_URL;
    (async () => {
      try {
        const res = await fetch(`${api}/api/orders/user/${encodeURIComponent(email)}?size=20`, { headers: authHeaders() });
        if (!res.ok) return;
        const data: unknown = await res.json();
        const list = (Array.isArray(data) ? data : ((data as { content?: unknown[] }).content ?? [])) as {
          id: number;
          paymentStatus?: string;
          orderStatus?: string;
        }[];
        const recent = list
          .filter((o) => o.paymentStatus === "paid" && o.orderStatus !== "cancelled")
          .slice(0, REORDER_ORDERS);
        const details = await Promise.all(
          recent.map((o) =>
            fetch(`${api}/api/orders/${o.id}`, { headers: authHeaders() })
              .then((r) => (r.ok ? r.json() : { items: [] }))
              .catch(() => ({ items: [] })),
          ),
        );
        const seen: string[] = [];
        for (const d of details as { items?: { productName: string }[] }[]) {
          for (const item of d.items ?? []) if (!seen.includes(item.productName)) seen.push(item.productName);
        }
        if (!cancelled) setNames(seen);
      } catch {
        /* ไม่แสดงส่วน "สั่งอีกครั้ง" */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return useMemo(
    () =>
      names
        .map((n) => products.find((p) => p.name === n && p.isAvailable !== false))
        .filter((p): p is Product => !!p)
        .slice(0, REORDER_LIMIT),
    [names, products],
  );
}

interface Props {
  products: Product[];
  categories: Category[];
  popular: Product[];
}

/**
 * หน้าแรกแบบแอป (iPhone / iPad — จอเล็กกว่า xl) ตามดีไซน์ "ดีไซน์ใหม่สำหรับ iPhone และ iPad"
 *
 * ทักทาย → ทางเข้าสาขา → ค้นหา → สั่งกลับบ้าน / ทานที่ร้าน → หมวด → สไลด์ → สั่งอีกครั้ง → ขายดี
 * กระดิ่งแจ้งเตือนอยู่มุมขวาของคำทักทาย (แทนตำแหน่งปุ่มโปรไฟล์เดิม)
 */
export default function AppHome({ products, categories, popular }: Props) {
  const router = useRouter();
  // ทักด้วยชื่อแรกของผู้ใช้ (ไม่ได้ login = ทักเฉย ๆ)
  const firstName = displayNameOf(useStoredUser()).split(/\s+/)[0] ?? "";
  // ทางลัด: ยังไม่เคยเลือก = สั่งกลับบ้าน + ทานที่ร้าน · เลือกแบบไหนไปแล้ว = แบบที่เหลือ + จองโต๊ะ
  const lastChoice = useOrderChoice();
  const modeTiles = MODE_TILES.filter((tile) => tile.id !== (lastChoice ?? "reserve"));
  const reorder = useReorder(products);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const results = q
    ? products.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)).slice(0, SEARCH_LIMIT)
    : [];

  const slides: Slide[] = [
    {
      key: "buffet",
      href: "/order-mode?step=dine",
      tag: t("ทานที่ร้าน"),
      title: t("บุฟเฟต์ {v0} ฿ ต่อ⁠คน", { v0: BUFFET_PRICE_PER_PERSON.toLocaleString("th-TH") }),
      sub: t("สั่งได้ไม่อั้น {BUFFET_MINUTES} นาที · สูงสุด {MAX_BUFFET_PAX} คน", { BUFFET_MINUTES: BUFFET_MINUTES, MAX_BUFFET_PAX: MAX_BUFFET_PAX }),
      image: HERO.food,
    },
    {
      key: "reserve",
      href: "/reservation",
      tag: t("จองโต๊ะ"),
      title: t("จองโต๊ะล่วงหน้า"),
      sub: t("เลือกวัน เวลา และจำนวนคน"),
      image: HERO.cake,
    },
    ...popular.slice(0, 2).map((p) => ({
      key: `p${p.id}`,
      href: productHref(p.category, p.name),
      tag: t("ขายดีของร้าน"),
      title: p.name,
      sub: formatBaht(p.price),
      image: p.img,
    })),
  ];

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (results.length > 0) router.push(productHref(results[0].category, results[0].name));
    else if (q) router.push(`/menu?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      <main className="mx-auto flex max-w-[920px] flex-col gap-[18px] px-5 pt-8 pb-10 sm:px-8 md:gap-6 md:pt-10 low:gap-4 low:pt-5">
        {/* ทักทาย ······ กระดิ่งแจ้งเตือน (แสดงเมื่อ login) */}
        <header className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="m-0 text-xs font-semibold tracking-[0.08em] text-brick sm:text-[13px]">
              {firstName ? t("สวัสดี คุณ{firstName}", { firstName: firstName }) : t("สวัสดี")}
            </p>
            <h1 className="m-0 font-display text-[26px] leading-normal font-bold sm:text-[32px]">{t("วันนี้อยากทานอะไรดี")}</h1>
          </div>
          <NotificationBell />
        </header>

        <div className="grid gap-[18px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-4">
          <Link
            href="/location"
            className="flex min-h-[60px] items-center gap-3 rounded-[20px] border border-line bg-white px-3.5 py-2.5 hover:border-line-strong"
          >
            <span className="flex size-10 flex-none items-center justify-center rounded-[14px] bg-warn-soft text-warn-ink">
              <NavIcon name="store" size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] text-muted">{t("มารับที่ร้าน · ทานที่ร้าน")}</span>
              <span className="block truncate text-[15px] font-semibold">{t("สาขาและเวลาเปิดร้าน")}</span>
            </span>
            <NavIcon name="chev" size={18} className="text-faint" />
          </Link>

          <form role="search" onSubmit={submitSearch} className="relative">
            <label className="flex h-12 items-center gap-2.5 rounded-full bg-sand px-4 text-muted md:h-[60px]">
              <NavIcon name="search" size={18} />
              <span className="sr-only">{t("ค้นหาเมนู")}</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("ค้นหาเค้ก ขนมปัง เครื่องดื่ม…")}
                className="min-w-0 flex-1 border-0 bg-transparent text-base text-ink placeholder:text-faint focus:outline-none"
              />
            </label>
            {q && (
              <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-[20px] border border-line bg-white shadow-[0_16px_36px_rgba(31,26,22,0.12)]">
                {results.length === 0 ? (
                  <p className="m-0 px-4 py-5 text-center text-sm text-muted">{t("ไม่พบเมนู “{q}”", { q: query.trim() })}</p>
                ) : (
                  <ul className="m-0 list-none p-0">
                    {results.map((p) => (
                      <li key={p.id}>
                        <Link
                          href={productHref(p.category, p.name)}
                          className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-warn-bg"
                        >
                          {p.img ? (
                            <img src={p.img} alt="" className="size-10 flex-none rounded-xl object-cover" />
                          ) : (
                            <span className="size-10 flex-none rounded-xl bg-sand" />
                          )}
                          <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                          <span className="flex-none text-sm font-semibold">{formatBaht(p.price)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </form>
        </div>

        {/* จอเตี้ยที่กว้างพอ: ทางลัดเรียงซ้าย แบนเนอร์อยู่ขวา หมวดหมู่ลงมาใต้ทั้งคู่ — เห็นสินค้าในจอแรก */}
        <div className="flex flex-col gap-[inherit] low:md:grid low:md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <nav aria-label={t("แบบการสั่ง")} className="grid grid-cols-2 gap-3 md:gap-4 low:md:grid-cols-1 low:md:gap-3">
            {modeTiles.map((tile) => (
              <ModeTile key={tile.id} {...tile} />
            ))}
          </nav>

          {categories.length > 0 && (
            <nav
              aria-label={t("หมวดหมู่")}
              className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:-mx-8 sm:px-8 [&::-webkit-scrollbar]:hidden low:md:order-last low:md:col-span-2"
            >
              <Link href="/menu" className="flex h-[38px] flex-none items-center rounded-full bg-ink px-[18px] text-sm font-semibold text-cream">
                {t("ทั้งหมด")}
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/menu?cat=${encodeURIComponent(c.slug)}`}
                  className="flex h-[38px] flex-none items-center rounded-full border border-line-strong bg-white px-4 text-sm whitespace-nowrap text-body hover:border-ink"
                >
                  {c.name}
                </Link>
              ))}
            </nav>
          )}

          <HomeCarousel slides={slides} />
        </div>

        {reorder.length > 0 && (
          <section aria-labelledby="home-reorder" className="flex flex-col gap-3">
            <SectionTitle id="home-reorder" title={t("สั่งอีกครั้ง")} href="/user/orders" link={t("ออเดอร์ทั้งหมด")} />
            <ul className="-mx-5 m-0 flex list-none gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:-mx-8 sm:px-8 [&::-webkit-scrollbar]:hidden">
              {reorder.map((p) => (
                <li key={p.id} className="w-[240px] flex-none">
                  <Link
                    href={productHref(p.category, p.name)}
                    className="flex items-center gap-3 rounded-[20px] border border-line bg-white p-2.5 hover:border-line-strong"
                  >
                    {p.img ? (
                      <img src={p.img} alt="" loading="lazy" className="size-14 flex-none rounded-[14px] object-cover" />
                    ) : (
                      <span className="size-14 flex-none rounded-[14px] bg-sand" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">{p.name}</span>
                      <span className="block text-[13px] text-muted">{formatBaht(p.price)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {popular.length > 0 && (
          <section aria-labelledby="home-popular-app" className="flex flex-col gap-3">
            <SectionTitle id="home-popular-app" title={t("ขายดีของร้าน")} href="/menu" link={t("ดูทั้งหมด")} />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
              {popular.slice(0, 6).map((p) => (
                <ProductCard key={p.id} {...p} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

interface ModeTileProps {
  id: OrderChoice | "reserve";
  href: string;
  title: string;
  sub: string;
  icon: "bag" | "table" | "calendar";
}

/** ทางลัดทั้งสามใบ — หน้าแรกแสดงสองใบ */
const MODE_TILES: ModeTileProps[] = [
  { id: "online", href: "/order-mode?step=online", title: "สั่งกลับบ้าน", sub: "จัดส่ง หรือมารับที่ร้าน", icon: "bag" },
  { id: "dine", href: "/order-mode?step=dine", title: "ทานที่ร้าน", sub: "เลือกโต๊ะ แล้วสั่งเป็นรอบ", icon: "table" },
  { id: "reserve", href: "/reservation", title: "จองโต๊ะ", sub: "เลือกวัน เวลา จำนวนคน", icon: "calendar" },
];

/** ทางลัดหน้าแรก — หน้าตาเหมือนกันทุกใบ (การ์ดขาว ไอคอนพื้นส้มอ่อน) */
function ModeTile({ href, title, sub, icon }: ModeTileProps) {
  return (
    <Link
      href={href}
      className="flex min-h-[68px] items-center gap-3 rounded-[22px] border border-line bg-white p-3.5 text-ink transition-transform hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick motion-safe:hover:-translate-y-0.5 md:min-h-[84px] md:p-4"
    >
      <span className="flex size-10 flex-none items-center justify-center rounded-[14px] bg-warn-soft text-warn-ink">
        <NavIcon name={icon} size={20} />
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] leading-normal font-bold sm:text-base">{t(title)}</span>
        <span className="block text-xs leading-snug text-muted">{t(sub)}</span>
      </span>
    </Link>
  );
}

function SectionTitle({ id, title, href, link }: { id: string; title: string; href: string; link: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 id={id} className="m-0 font-display text-[19px] font-bold sm:text-2xl">
        {title}
      </h2>
      <Link href={href} className="text-[13px] font-semibold text-muted hover:text-brick">
        {link}
      </Link>
    </div>
  );
}
