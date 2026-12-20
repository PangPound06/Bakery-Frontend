"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, ButtonLink, cx } from "@/components/ds";
import PopularCarousel from "@/components/ui/PopularCarousel";
import { BUFFET_MINUTES, BUFFET_PRICE_PER_PERSON, MAX_BUFFET_PAX } from "@/lib/dineIn";
import type { Category } from "@/types/product";
import { t } from "@/lib/i18n";

/** สินค้าที่หน้าแรกจอคอมใช้ (โครงเดียวกับที่ app/page.tsx โหลดมา) */
export interface HomeProduct {
  id: number;
  name: string;
  type: string;
  category: string;
  price: number;
  img: string;
  description: string;
  stockQuantity: number;
  isAvailable: boolean;
  options?: string | null;
}

/** รูปประจำหมวด (public/images/hero/) — หมวดใหม่ที่ยังไม่มีรูปใช้พื้นสีแทน */
const CATEGORY_IMAGES: Record<string, string> = {
  bakery: "/images/hero/Bakery.jpg",
  cake: "/images/hero/Cake.jpg",
  drink: "/images/hero/Drink.jpg",
  food: "/images/hero/Food.jpg",
  appetizer: "/images/hero/Appetizer.jpg",
};

/** ชื่อไทยของหมวด (ชื่อในฐานข้อมูลเป็นภาษาอังกฤษ) — หมวดใหม่ที่ไม่มีในนี้แสดงชื่อเดิมอย่างเดียว */
const CATEGORY_LABELS: Record<string, string> = {
  bakery: "ขนมปัง",
  cake: "เค้ก",
  drink: "เครื่องดื่ม",
  food: "อาหาร",
  appetizer: "ของทานเล่น",
};

/** สลับรูปขายดีในกรอบหลักทุกกี่มิลลิวินาที */
const SLIDE_MS = 5000;
const DINE_IN_IMAGE = "/images/hero/Food.jpg";

/** ไอคอนเส้น 24×24 ใช้สีตามตัวอักษร */
const ICONS = {
  calendar: "M4 7h16v13H4zM4 11h16M8 4v5M16 4v5",
  down: "M12 5v14M6 13l6 6 6-6",
  pin: "M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12zM12 6.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z",
  cup: "M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3c-1 1.5 1 2.5 0 4M12 3c-1 1.5 1 2.5 0 4",
  menu: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4",
  oven: "M3 5h18v15H3zM3 9h18M7 7h.01M10 7h.01M7 13h10v4H7z",
  butter: "M4 14l8-5 8 5-8 5zM4 14v3l8 5 8-5v-3",
  bag: "M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2",
  table: "M3 9h18M12 9v11M8 20h8M5 9l-1 7M19 9l1 7",
  arrow: "M5 12h14M13 6l6 6-6 6",
  cupSmall: "M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 11h1.5a2.5 2.5 0 0 1 0 5H17",
} as const;

function Icon({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "arrow" || name === "down" ? 2.2 : 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

/** วงกลมลูกศรสีอิฐ (ตกแต่ง — ตัวลิงก์คือการ์ดทั้งใบ) */
function ArrowDot() {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 flex-none items-center justify-center rounded-full bg-brick text-white transition-transform duration-300 motion-safe:group-hover:translate-x-0.5"
    >
      <Icon name="arrow" className="size-[18px]" />
    </span>
  );
}

/** เส้นสั้นต่อท้ายหัวข้อเล็ก/หัวข้อส่วน */
const RULE = "after:h-0.5 after:w-12 after:bg-current after:content-['']";

/**
 * หน้าแรกจอคอม (≥ 1280px) แบบคาเฟ่พรีเมียม — หัวเรื่อง + รูปขายดีแต่ละหมวด, เมนูตามหมวด, เมนูขายดี, ทานที่ร้าน, จุดเด่นร้าน
 * จอคอมเลือกเมนูจากหมวดบนหน้านี้ — ปุ่มเลือกแบบการสั่งพากลับมาหน้านี้เสมอ (ไม่ไป /menu)
 * มือถือ / iPad ใช้ AppHome (ไม่เกี่ยวกับไฟล์นี้) · ข้อความกับรูปอยู่คนละช่องเสมอ (BUSINESS_RULES.md ข้อ 7)
 */
export default function DesktopHome({
  products,
  categories,
  popular,
  bestByCategory,
}: {
  products: HomeProduct[];
  categories: Category[];
  popular: HomeProduct[];
  /** ขายดีอันดับ 1 ของแต่ละหมวด — โชว์สลับในกรอบรูปหลัก */
  bestByCategory: HomeProduct[];
}) {
  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      <Hero slides={bestByCategory} menuCount={products.length} categoryCount={categories.length} />
      {categories.length > 0 && <CategoryRow categories={categories} />}

      {popular.length > 0 && (
        <section className="mt-8 bg-ink py-20 text-cream" aria-labelledby="home-popular">
          <div className="mx-auto max-w-[1240px] px-6">
            <p className="m-0 mb-2 text-sm text-apricot">{t("จากยอดขายจริงของร้าน")}</p>
            <h2 id="home-popular" className="m-0 mb-10 font-display text-[40px] font-semibold">
              {t("เมนูขายดี")}
            </h2>
            <PopularCarousel items={popular} />
          </div>
        </section>
      )}

      <DineIn />
      <Highlights />
    </div>
  );
}

/** id ของส่วน "เมนูของเรา" — ปุ่มเริ่มสั่งเลยเลื่อนลงมาที่นี่ */
const CATEGORIES_ID = "home-categories";

/** ความกว้างของคอลัมน์ข้อความหัวเรื่อง — แถวปุ่มและแถวข้อมูลร้านกว้างเท่าย่อหน้า */
const HERO_TEXT_WIDTH = "w-[440px]";

function Hero({ slides, menuCount, categoryCount }: { slides: HomeProduct[]; menuCount: number; categoryCount: number }) {
  const scrollToMenu = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(CATEGORIES_ID)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <section className="bg-[radial-gradient(120%_90%_at_0%_0%,white_0,var(--color-cream)_45%,var(--color-sand)_100%)]">
      <div className="mx-auto grid max-w-[1240px] grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] items-center gap-10 px-6 pt-14 pb-12">
        <div className="min-w-0">
          <p className={cx("m-0 flex items-center gap-3 text-sm font-semibold text-brick", RULE)}>{t("Pound Bakery · อบใหม่ทุกวัน")}</p>
          <h1 className="m-0 mt-4 font-display text-[84px] leading-[1.15] font-bold text-ink-soft">
            <span className="text-brick">{t("เนยแท้")}</span>
            <br />
            {t("หอมทั้งบ้าน")}
          </h1>
          <p className={cx("m-0 mt-5 mb-7 text-[17px] leading-relaxed text-body", HERO_TEXT_WIDTH)}>
            {t("ปอนด์เค้ก ขนมปัง และขนมอบ อบใหม่ทุกวัน สั่งออนไลน์ให้ส่งถึงบ้าน มารับที่ร้าน หรือนั่งทานที่ร้าน")}
          </p>
          <div className={cx("flex gap-2", HERO_TEXT_WIDTH)}>
            <Button size="sm" className="flex-auto" onClick={scrollToMenu}>
              {t("เริ่มสั่งเลย")}
              <Icon name="down" className="size-4" />
            </Button>
            <ButtonLink href="/reservation" variant="secondary" size="sm" className="flex-auto">
              <Icon name="calendar" className="size-4" />
              {t("จองโต๊ะ")}
            </ButtonLink>
            <ButtonLink href="/location" variant="secondary" size="sm" className="flex-auto">
              <Icon name="pin" className="size-4" />
              {t("สาขาของเรา")}
            </ButtonLink>
          </div>

          {/* ข้อมูลร้าน — แสดงอย่างเดียว ไม่ใช่ปุ่ม */}
          <dl className={cx("m-0 mt-9 flex justify-between", HERO_TEXT_WIDTH)}>
            {[
              [String(menuCount), t("เมนู")],
              [String(categoryCount), t("หมวด")],
              [t("ทุกวัน"), t("อบใหม่")],
              [t("3 แบบ"), t("ส่ง · รับ · ทานที่ร้าน")],
            ].map(([value, label], i) => (
              <div key={label} className={cx("flex flex-col-reverse leading-tight", i > 0 && "border-l border-line-strong pl-[18px]")}>
                <dt className="mt-1 text-[13px] text-muted">{label}</dt>
                <dd className="m-0 text-2xl font-bold text-ink-soft">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <BestSellerSlides slides={slides} />
      </div>
    </section>
  );
}

/**
 * กรอบรูปหลัก — ขายดีอันดับ 1 ของแต่ละหมวด สลับเองทุก 5 วินาที (หยุดเมื่อชี้เมาส์ / ผู้ใช้ปิดการเคลื่อนไหว)
 * เป็นรูปโชว์อย่างเดียว กดไม่ได้ · จุดด้านล่างใช้เลือกรูปเอง
 */
function BestSellerSlides({ slides }: { slides: HomeProduct[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const active = count > 0 ? current % count : 0;

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setCurrent((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [count, paused]);

  return (
    <div className="grid min-w-0 gap-3" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[28px] bg-sand shadow-[0_30px_50px_-30px_rgba(31,26,22,0.8)]">
        {slides.map((p, i) =>
          p.img ? (
            <img
              key={p.id}
              src={p.img}
              alt={i === active ? p.name : ""}
              aria-hidden={i !== active}
              className={cx("absolute inset-0 size-full object-cover transition-opacity duration-700", i === active ? "opacity-100" : "opacity-0")}
            />
          ) : null,
        )}
      </div>
      {count > 1 && (
        <div role="tablist" aria-label={t("ขายดีแต่ละหมวด")} className="flex justify-end">
          {slides.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={p.name}
              onClick={() => setCurrent(i)}
              className="flex h-11 items-center px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick"
            >
              <span className={cx("block h-2 rounded-full transition-all", i === active ? "w-6 bg-brick" : "w-2 bg-line-strong")} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CategoryRow({ categories }: { categories: Category[] }) {
  return (
    <section id={CATEGORIES_ID} className="mx-auto max-w-[1240px] scroll-mt-24 px-6 pt-14 pb-12" aria-labelledby="home-categories-title">
      <h2 id="home-categories-title" className={cx("m-0 mb-6 flex items-center gap-4 font-display text-[38px] font-semibold text-ink-soft", RULE)}>
        {t("เมนูของเรา")}
      </h2>
      <div className="grid grid-cols-5 gap-4">
        {categories.map((cat) => {
          const thai = CATEGORY_LABELS[cat.slug];
          return (
            <Link
              key={cat.id}
              href={`/${cat.slug}`}
              className="group grid gap-2.5 rounded-[20px] border border-line bg-white p-2 shadow-[0_14px_24px_-20px_rgba(31,26,22,0.6)] transition-transform duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick motion-safe:hover:-translate-y-1"
            >
              <span className="block aspect-[4/3] overflow-hidden rounded-[14px] bg-sand">
                {CATEGORY_IMAGES[cat.slug] && (
                  <img
                    src={CATEGORY_IMAGES[cat.slug]}
                    alt=""
                    className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                  />
                )}
              </span>
              <span className="flex items-center justify-between gap-2 pr-1 pb-1 pl-1.5">
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-ink-soft">{thai ? t(thai) : cat.name}</span>
                  {thai && <span className="block truncate text-xs text-muted">{cat.name}</span>}
                </span>
                <ArrowDot />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function DineIn() {
  return (
    <section className="mx-auto grid max-w-[1240px] grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-center gap-14 px-6 py-20" aria-labelledby="home-dine-in">
      <img
        src={DINE_IN_IMAGE}
        alt=""
        className="aspect-[16/10] w-full rounded-[28px] object-cover shadow-[0_30px_50px_-30px_rgba(31,26,22,0.8)]"
      />
      <div className="min-w-0">
        <p className={cx("m-0 flex items-center gap-3 text-sm font-semibold text-brick", RULE)}>{t("ทานที่ร้าน")}</p>
        <h2 id="home-dine-in" className="m-0 mt-3 font-display text-[44px] leading-[1.25] font-semibold text-ink-soft">
          {t("นั่งสบาย สั่งได้หลายรอบ")}
          <br />
          {t("จ่ายทีเดียวตอนเช็กบิล")}
        </h2>
        <p className="m-0 mt-4 mb-5 max-w-[40ch] leading-relaxed text-body">{t("เลือกโต๊ะ แล้วสั่งเป็นรอบส่งเข้าครัว จะสั่งทีละจานหรือบุฟเฟต์ก็ได้")}</p>
        <div className="mb-6 grid max-w-[440px] grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-line bg-white px-4 py-3">
            <span className="block text-[15px] font-semibold text-ink-soft">A la carte</span>
            <span className="block text-[13px] text-muted">{t("สั่งตามเมนู จ่ายตามจริง")}</span>
          </div>
          <div className="rounded-2xl border border-line bg-white px-4 py-3">
            <span className="block text-[15px] font-semibold text-ink-soft">
              {t("บุฟเฟต์")} <span className="text-brick">{BUFFET_PRICE_PER_PERSON.toLocaleString("th-TH")} ฿</span>
            </span>
            <span className="block text-[13px] text-muted">
              {t("ต่อคน · {minutes} นาที · สูงสุด {pax} คน", { minutes: BUFFET_MINUTES, pax: MAX_BUFFET_PAX })}
            </span>
          </div>
        </div>
        {/* เลือกแบบการสั่ง — เสร็จแล้วกลับหน้าแรก (order-mode ตัดสินปลายทาง) */}
        <p className="m-0 mb-2.5 text-sm font-semibold text-muted">{t("วันนี้จะสั่งแบบไหน")}</p>
        <div className="grid max-w-[440px] grid-cols-2 gap-2.5">
          <ButtonLink href="/order-mode?step=online" variant="secondary">
            <Icon name="bag" className="size-[18px]" />
            {t("สั่งกลับบ้าน")}
          </ButtonLink>
          <ButtonLink href="/order-mode?step=dine">
            <Icon name="cupSmall" className="size-[18px]" />
            {t("ทานที่ร้าน")}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function Highlights() {
  const items = [
    ["oven", t("อบใหม่ทุกวัน"), t("สดจากเตาทุกวัน")],
    ["butter", t("ใช้เนยแท้"), t("หอมกรุ่นทุกชิ้น")],
    ["bag", t("ส่งถึงบ้าน"), t("หรือมารับที่ร้าน")],
    ["table", t("จองโต๊ะล่วงหน้า"), t("เลือกวัน เวลา จำนวนคน")],
  ] as const;
  return (
    <section className="mx-auto max-w-[1240px] px-6 pb-16" aria-label={t("จุดเด่นของร้าน")}>
      <ul className="m-0 grid list-none grid-cols-4 rounded-[28px] bg-ink-soft px-2.5 py-6 text-cream">
        {items.map(([icon, title, sub], i) => (
          <li key={icon} className={cx("grid justify-items-center gap-2 px-4 py-1.5 text-center", i > 0 && "border-l border-ink-edge")}>
            <Icon name={icon} className="size-8 text-apricot" />
            <span>
              <span className="block text-[15px] font-semibold">{title}</span>
              <span className="block text-[13px] text-mist">{sub}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
