"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button, cx, SkeletonRegion } from "@/components/ds";
import ChoiceDialog from "@/components/dinein/ChoiceDialog";
import MenuTile from "@/components/dinein/MenuTile";
import { availabilityOf, choicesFor, needsChoice, toMenuProduct, unitsInRound, type MenuChoice, type MenuProduct } from "@/components/dinein/menu";
import { useDineSession } from "@/components/dinein/useDineSession";
import { useRoundCart } from "@/components/dinein/useRoundCart";
import { useBuffetTimer } from "@/lib/diningSession";
import type { ApiProduct, Category } from "@/types/product";
import { t } from "@/lib/i18n";
import { ProductGridSkeleton } from "@/components/skeletons";

/** ข้อความยืนยันหลังเพิ่มลงตะกร้า แสดงค้างไว้กี่มิลลิวินาที */
const TOAST_MS = 2600;
const ALL = "all";
/** กริดเมนูทานที่ร้าน — ใช้ทั้งรายการจริงและโครงร่างตอนโหลด */
const DINE_IN_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:gap-[18px]";

/**
 * เมนูทานที่ร้าน — กด + ใส่ "รอบ" ที่กำลังสั่ง แล้วไปส่งเข้าครัวที่หน้าตะกร้า (/dine-in/round)
 *
 * รอบที่ยังไม่ส่ง = ตะกร้าทานในร้านที่ server · ราคา เวลาบุฟเฟต์ และ stock ตัดสินที่ backend ทั้งหมด
 * หน้านี้แค่กันกดสิ่งที่รู้อยู่แล้วว่าไม่ผ่าน (ของหมด / เกินจำนวน / หมดเวลา) ให้ลูกค้าไม่ต้องเจอข้อผิดพลาด
 * โต๊ะ เวลาบุฟเฟต์ และปุ่มเช็กบิลอยู่ที่ป้ายโต๊ะ (DineInBar) เหมือนหน้าอื่น
 */
export default function DineInMenuPage() {
  const session = useDineSession();
  const { tableNo, dineType, toLogin } = session;
  const buffet = dineType === "buffet";
  const timer = useBuffetTimer(buffet, tableNo);
  const closed = timer?.expired ?? false;
  const round = useRoundCart(toLogin);
  const catalog = useCatalog();

  const [category, setCategory] = useState(ALL);
  const [picking, setPicking] = useState<MenuProduct | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  const closePicker = useCallback(() => setPicking(null), []);

  const add = async (product: MenuProduct, choice: MenuChoice) => {
    if (await round.add(product, choice)) {
      setPicking(null);
      setToast(t("เพิ่ม {name} ลงตะกร้าแล้ว", { name: product.name }));
    }
  };

  const onAdd = (product: MenuProduct) => {
    if (needsChoice(product)) setPicking(product);
    else void add(product, choicesFor(product)[0]);
  };

  const visible = catalog.products.filter((p) => category === ALL || p.category === category);

  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      {toast && (
        <div
          role="status"
          className="fixed inset-x-4 top-20 z-[60] mx-auto flex max-w-md items-center gap-2.5 rounded-[18px] bg-success-soft px-4.5 py-3.5 font-semibold text-success-ink shadow-[0_8px_20px_rgba(31,26,22,0.12)] motion-safe:animate-rise"
        >
          <CheckIcon />
          <span className="min-w-0 flex-1">{toast}</span>
          <Link href="/dine-in/round" className="flex-none underline underline-offset-2">
            {t("ดูตะกร้า")}
          </Link>
        </div>
      )}

      <main className="mx-auto max-w-[1240px] px-4 pt-6 pb-10 sm:px-6 lg:pt-10 lg:pb-24">
        <h1 className="m-0 mb-4 font-display text-[32px] font-bold sm:text-5xl lg:mb-5">{t("สั่งอาหาร")}</h1>

        <div role="tablist" aria-label={t("หมวดเมนู")} className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ slug: ALL, name: t("ทั้งหมด") }, ...catalog.categories].map((c) => {
            const on = category === c.slug;
            return (
              <button
                key={c.slug}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setCategory(c.slug)}
                className={cx(
                  "min-h-11 flex-none rounded-full border-[1.5px] px-4.5 text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick",
                  on ? "border-ink bg-ink text-cream" : "border-line bg-white text-ink hover:border-line-strong",
                )}
              >
                {c.name}
              </button>
            );
          })}
        </div>

        {closed && (
          <p className="m-0 mb-5 rounded-2xl bg-danger-soft px-4 py-3.5 text-sm text-danger">
            {t("หมดเวลาสั่งบุฟเฟต์แล้ว สั่งเพิ่มไม่ได้ · เช็กบิลได้ตามปกติ")}
          </p>
        )}
        {round.error && (
          <p role="alert" className="m-0 mb-5 rounded-2xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
            {round.error}
          </p>
        )}

        {catalog.state === "loading" && (
          <SkeletonRegion>
            <ProductGridSkeleton count={6} className={DINE_IN_GRID} />
          </SkeletonRegion>
        )}
        {catalog.state === "error" && (
          <div className="flex flex-col items-start gap-3 rounded-[26px] border border-line bg-white p-6">
            <p className="m-0">{t("โหลดเมนูไม่สำเร็จ")}</p>
            <Button variant="secondary" onClick={catalog.reload}>
              {t("ลองใหม่")}
            </Button>
          </div>
        )}
        {catalog.state === "ready" && visible.length === 0 && (
          <p className="rounded-[26px] border border-line bg-white p-6 text-muted">{t("ยังไม่มีเมนูในหมวดนี้")}</p>
        )}

        <div className={DINE_IN_GRID}>
          {visible.map((p) => (
            <MenuTile
              key={p.id}
              product={p}
              units={unitsInRound(p.id, round.items)}
              availability={availabilityOf(p, round.items, closed || round.busy)}
              buffet={buffet}
              onAdd={() => onAdd(p)}
            />
          ))}
        </div>
      </main>

      {picking && (
        <ChoiceDialog
          key={picking.id}
          product={picking}
          items={round.items}
          buffet={buffet}
          busy={round.busy}
          onConfirm={(choice) => void add(picking, choice)}
          onClose={closePicker}
        />
      )}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

type CatalogState = "loading" | "ready" | "error";

/** หมวดที่เปิดอยู่และสินค้าในหมวดเหล่านั้น (API สาธารณะ ไม่ต้อง login) */
function useCatalog() {
  const [categories, setCategories] = useState<Pick<Category, "slug" | "name">[]>([]);
  const [products, setProducts] = useState<MenuProduct[]>([]);
  const [state, setState] = useState<CatalogState>("loading");

  const load = useCallback(async () => {
    const api = process.env.NEXT_PUBLIC_API_URL;
    try {
      const [catRes, prodRes] = await Promise.all([fetch(`${api}/api/categories/active`), fetch(`${api}/api/products`)]);
      if (!catRes.ok || !prodRes.ok) throw new Error("catalog");
      const cats: Category[] = await catRes.json();
      const prods: ApiProduct[] = await prodRes.json();
      const active = new Set(cats.map((c) => c.slug));
      setCategories(cats.map(({ slug, name }) => ({ slug, name })));
      setProducts(prods.filter((p) => active.has(p.category)).map(toMenuProduct));
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    // setState เกิดหลัง await ใน load ไม่ใช่ใน effect ตรงๆ
    void load();
  }, [load]);

  const reload = useCallback(() => {
    setState("loading");
    void load();
  }, [load]);

  /** โหลดใหม่เงียบๆ (ไม่ขึ้นวงหมุน) — หลังส่งรอบ stock เปลี่ยน */
  const refresh = useCallback(() => void load(), [load]);

  return { categories, products, state, reload, refresh };
}
