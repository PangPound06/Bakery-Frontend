"use client";

import { useEffect, useState } from "react";
import AppHome from "@/components/home/AppHome";
import DesktopHome, { type HomeProduct as Product } from "@/components/home/DesktopHome";
import { DESKTOP_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import type { ApiProduct, Category } from "@/types/product";
import { HomeSkeleton } from "@/components/skeletons";
import { productsUrl } from "@/lib/cart";

/** เมนูยอดนิยมที่แสดงสูงสุด */
const POPULAR_LIMIT = 10;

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
  options: item.options ?? null,
});

const inStock = (p: Product) => p.isAvailable && (p.stockQuantity > 0 || p.stockQuantity === 9999);

/**
 * หน้าแรก — มือถือ / iPad ใช้หน้าแบบแอป (AppHome) · จอคอมใช้ DesktopHome
 * ข้อมูลชุดเดียวกัน: สินค้า หมวดที่เปิด และเมนูขายดีจากยอดขายจริง (GET /api/orders/stats/top-products)
 */
export default function HomePage() {
  const { products, categories, popular, bestByCategory, loading } = useHomeData();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);

  if (loading) return <HomeSkeleton />;

  if (!isDesktop) return <AppHome products={products} categories={categories} popular={popular} />;

  return <DesktopHome products={products} categories={categories} popular={popular} bestByCategory={bestByCategory} />;
}

/**
 * สินค้าทั้งหมด หมวดที่เปิด เมนูขายดี (จับคู่ชื่อจากสถิติกับสินค้าที่ยังขายอยู่)
 * และขายดีอันดับ 1 ของแต่ละหมวด (หมวดที่ยังไม่มียอดขายใช้สินค้าตัวแรกที่มีของ)
 */
function useHomeData() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [popular, setPopular] = useState<Product[]>([]);
  const [bestByCategory, setBestByCategory] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const api = process.env.NEXT_PUBLIC_API_URL;
    const load = async () => {
      try {
        const [prodRes, catRes, topRes] = await Promise.all([
          fetch(productsUrl()),
          fetch(`${api}/api/categories/active`),
          fetch(`${api}/api/orders/stats/top-products?days=all`),
        ]);
        const all: Product[] = prodRes.ok ? ((await prodRes.json()) as ApiProduct[]).map(toProduct) : [];
        const cats: Category[] = catRes.ok ? await catRes.json() : [];
        const tops: { productName: string }[] = topRes.ok ? ((await topRes.json()).topProducts ?? []) : [];

        const seen = new Set<string>();
        const pop: Product[] = [];
        for (const top of tops) {
          const match = all.find((p) => p.name === top.productName);
          if (match && !seen.has(match.name) && inStock(match)) {
            seen.add(match.name);
            pop.push(match);
          }
          if (pop.length >= POPULAR_LIMIT) break;
        }
        if (cancelled) return;
        setProducts(all);
        setCategories(cats);
        setPopular(pop);
        setBestByCategory(topPerCategory(cats, tops, all));
      } catch {
        /* โหลดไม่ได้ — แสดงส่วนที่ไม่ต้องใช้ข้อมูลไปก่อน */
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { products, categories, popular, bestByCategory, loading };
}

/** สินค้าขายดีอันดับ 1 ของแต่ละหมวด ตามลำดับหมวด — tops เรียงจากขายมากไปน้อยแล้ว */
function topPerCategory(categories: Category[], tops: { productName: string }[], all: Product[]): Product[] {
  const available = all.filter(inStock);
  return categories.flatMap((cat) => {
    const inCategory = available.filter((p) => p.category === cat.slug);
    const best = tops.map((top) => inCategory.find((p) => p.name === top.productName)).find(Boolean) ?? inCategory[0];
    return best ? [best] : [];
  });
}
