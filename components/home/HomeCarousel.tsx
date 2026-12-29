"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/components/ds";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { t } from "@/lib/i18n";

export interface Slide {
  key: string;
  href: string;
  tag: string;
  title: string;
  sub: string;
  image?: string;
}

/** เลื่อนไปภาพถัดไปเองทุกกี่วินาที */
export const AUTOPLAY_SECONDS = 5;

/**
 * ภาพสไลด์หน้าแรก
 *
 * - เลื่อนเองทุก AUTOPLAY_SECONDS วินาที (วนกลับภาพแรก) — หยุดเมื่อผู้ใช้แตะ/ชี้ค้าง/แท็บไม่ได้เปิดอยู่
 *   และไม่เลื่อนเองเลยถ้าเครื่องตั้งค่า "ลดการเคลื่อนไหว"
 * - ปัดด้วยนิ้วได้ (scroll-snap) จุดด้านล่างบอกว่าอยู่ภาพไหน และกดจุดเพื่อไปภาพนั้นได้
 * - จอเตี้ย (low): ความสูงตามข้อความ รูปครอปให้พอดีช่อง ไม่ดันสินค้าด้านล่างตกจอ
 * - ข้อความกับรูปอยู่คนละช่อง ไม่ซ้อนกัน (BUSINESS_RULES.md ข้อ 7)
 */
export default function HomeCarousel({ slides }: { slides: Slide[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const count = slides.length;

  const goTo = useCallback((i: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
  }, []);

  // ภาพปัจจุบันคำนวณจากตำแหน่งเลื่อน — ตรงทั้งตอนปัดเองและตอนเลื่อนอัตโนมัติ
  const onScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    setIndex(Math.round(track.scrollLeft / track.clientWidth));
  };

  useEffect(() => {
    if (count < 2 || paused || reduceMotion) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const track = trackRef.current;
      if (!track || track.clientWidth === 0) return;
      const current = Math.round(track.scrollLeft / track.clientWidth);
      goTo((current + 1) % count);
    }, AUTOPLAY_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, [count, paused, reduceMotion, goTo]);

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("แนะนำจากร้าน")}
      className="flex flex-col gap-2.5"
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-[24px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((s, i) => (
          <Link
            key={s.key}
            href={s.href}
            aria-roledescription="slide"
            aria-label={t("{v0} จาก {count}: {title}", { v0: i + 1, count: count, title: s.title })}
            className="grid min-h-[168px] w-full flex-none snap-start grid-cols-[minmax(0,1fr)_132px] bg-ink text-cream focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-apricot sm:min-h-[200px] sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] md:min-h-[240px] low:min-h-[min(200px,40svh)]"
          >
            <span className="flex min-w-0 flex-col justify-center gap-2 p-5 sm:p-7 short:p-4">
              <span className="self-start rounded-full bg-apricot px-2.5 py-1 text-[11px] font-bold text-ink sm:text-xs">{s.tag}</span>
              <span className="font-display text-[21px] leading-snug font-bold break-words sm:text-[28px] md:text-[32px] low:text-[24px] short:text-[20px]">{s.title}</span>
              <span className="text-[13px] leading-normal text-mist sm:text-[15px]">{s.sub}</span>
            </span>
            <span className="block min-h-full bg-ink-soft low:relative">
              {s.image && <img src={s.image} alt="" className="size-full object-cover low:absolute low:inset-0" loading={i === 0 ? "eager" : "lazy"} />}
            </span>
          </Link>
        ))}
      </div>
      {count > 1 && (
        <div className="-mt-2 flex justify-center" aria-label={t("เลือกภาพ")}>
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              aria-label={t("ภาพที่ {v0}: {title}", { v0: i + 1, title: s.title })}
              aria-current={i === index ? "true" : undefined}
              onClick={() => goTo(i)}
              // พื้นที่กด 44×44px ตามขนาดนิ้ว แต่จุดที่เห็นยังเล็กเท่าเดิม
              className="flex h-11 min-w-11 items-center justify-center"
            >
              <span
                className={cx(
                  "block h-2 rounded-full transition-[width,background-color] duration-300",
                  i === index ? "w-[22px] bg-ink" : "w-2 bg-line-strong",
                )}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
