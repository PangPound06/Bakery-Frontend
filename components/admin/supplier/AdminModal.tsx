"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** โมดัลที่เปิดอยู่ (ซ้อนกันได้ เช่น เพิ่มรายการวัตถุดิบจากในฟอร์ม PO) — Esc ปิดเฉพาะอันบนสุด */
const openModals: symbol[] = [];

/**
 * กรอบโมดัลของหน้า Supplier — หัวสี amber + ปุ่มปิด · กด Esc ปิดได้
 * จอเล็กขึ้นจากด้านล่างแบบ sheet และเลื่อนในตัวโมดัล (หัวกับท้ายค้างไว้)
 */
export default function AdminModal({ title, onClose, footer, wide, children }: {
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const id = Symbol("modal");
    openModals.push(id);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openModals.at(-1) === id) closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      openModals.splice(openModals.indexOf(id), 1);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`bg-white w-full ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"} max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl shadow-2xl`}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-amber-500 rounded-t-2xl shrink-0">
          <h2 className="text-base md:text-lg font-bold text-white truncate">{title}</h2>
          <button
            onClick={onClose}
            aria-label="ปิด"
            className="size-8 shrink-0 grid place-items-center rounded-lg text-white hover:bg-amber-600"
          >
            ✕
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
        {footer && <div className="flex gap-3 px-5 py-4 border-t border-gray-100 shrink-0">{footer}</div>}
      </div>
    </div>
  );
}
