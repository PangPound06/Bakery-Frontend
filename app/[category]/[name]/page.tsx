"use client";

import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import ProductDetail from "@/components/ui/ProductDetail";
import { ProductDetailSkeleton } from "@/components/skeletons";

interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
}

export default function ProductDetailPage() {
  const params = useParams();
  const categorySlug = params.category as string;

  const [categoryInfo, setCategoryInfo] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategory = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/categories`,
        );
        if (res.ok) {
          const cats: Category[] = await res.json();
          const found = cats.find((c) => c.slug === categorySlug);
          if (found) setCategoryInfo(found);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchCategory();
  }, [categorySlug]);

  // ✅ Dynamic page title
  useEffect(() => {
    const name = (params.name as string).replace(/-/g, " ");
    document.title = `${name} - PoundBakery`;
  }, [params.name]);

  if (loading) return <ProductDetailSkeleton />;

  return (
    <ProductDetail
      category={categorySlug}
      categoryIcon={categoryInfo?.icon || "📦"}
      categoryLabel={categoryInfo?.name || categorySlug}
    />
  );
}
