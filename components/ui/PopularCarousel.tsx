"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import ProductCard from "@/components/ui/ProductCard";
import { t } from "@/lib/i18n";

interface Product {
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

export default function PopularCarousel({
  items,
  interval = 3500,
}: {
  items: Product[];
  interval?: number;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  // เลื่อน track ให้สไลด์ที่ idx มาอยู่ซ้ายสุด
  const scrollToIndex = useCallback((idx: number) => {
    const track = trackRef.current;
    if (!track) return;
    const child = track.children[idx] as HTMLElement | undefined;
    if (!child) return;
    track.scrollTo({
      left: child.offsetLeft - track.offsetLeft,
      behavior: "smooth",
    });
  }, []);

  // เลื่อนอัตโนมัติไปทางขวา (วนกลับเมื่อถึงตัวสุดท้าย)
  useEffect(() => {
    if (paused || items.length <= 1) return;
    const id = setInterval(() => {
      setCurrent((c) => (c + 1) % items.length);
    }, interval);
    return () => clearInterval(id);
  }, [paused, items.length, interval]);

  // เมื่อ current เปลี่ยน → เลื่อน track
  useEffect(() => {
    scrollToIndex(current);
  }, [current, scrollToIndex]);

  // ถ้าจำนวน items เปลี่ยน รีเซ็ตกลับตัวแรก (ปรับ state ระหว่าง render ตามแนวทางของ React)
  const [itemCount, setItemCount] = useState(items.length);
  if (itemCount !== items.length) {
    setItemCount(items.length);
    setCurrent(0);
  }

  if (!items || items.length === 0) return null;

  const go = (idx: number) => {
    setCurrent(((idx % items.length) + items.length) % items.length);
  };

  return (
    <div className="relative">
      {/* แทร็คเลื่อน */}
      <div
        ref={trackRef}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="flex gap-3 sm:gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-mandatory scroll-smooth pb-2"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="snap-start shrink-0 w-[78%] sm:w-[46%] md:w-[31.5%] lg:w-[23.5%]"
          >
            <ProductCard {...item} />
          </div>
        ))}
      </div>

      {/* ปุ่มเลื่อน + จุด (dots) + ปุ่มหยุด/เล่น — อยู่ใต้การ์ด ไม่ลอยทับการ์ด (BUSINESS_RULES.md ข้อ 7)
          ปุ่มเลื่อนสีส้มอ่อน ให้ต่างจากการ์ดสีขาวบนพื้นมืด */}
      <div className="flex items-center justify-center gap-2 mt-5">
        <ArrowButton
          label={t("ก่อนหน้า")}
          onClick={() => {
            setPaused(true);
            go(current - 1);
          }}
        >
          ‹
        </ArrowButton>
        {items.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setPaused(true);
              setCurrent(i);
            }}
            aria-label={t("ไปสไลด์ที่ {v0}", { v0: i + 1 })}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === current
                ? "w-6 bg-apricot"
                : "w-2 bg-ink-edge hover:bg-mist"
            }`}
          />
        ))}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? t("เล่นสไลด์") : t("หยุดสไลด์")}
          className="ml-2 w-7 h-7 rounded-full bg-ink-line text-cream hover:bg-ink-edge flex items-center justify-center text-[11px] transition-colors"
        >
          {paused ? "▶" : "❚❚"}
        </button>
        <ArrowButton
          label={t("ถัดไป")}
          onClick={() => {
            setPaused(true);
            go(current + 1);
          }}
        >
          ›
        </ArrowButton>
      </div>
    </div>
  );
}

function ArrowButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="hidden size-10 items-center justify-center rounded-full bg-apricot text-xl leading-none text-ink transition-colors hover:bg-apricot-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-apricot sm:flex"
    >
      {children}
    </button>
  );
}
