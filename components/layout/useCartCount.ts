"use client";

import { useEffect, useState } from "react";
import { authHeaders, getToken } from "@/lib/auth";
import { CART_UPDATED, cartUrl, type CartMode } from "@/lib/cart";
import type { CartResponse } from "@/types/cart";

export interface CartCount {
  /** จำนวนชิ้นทั้งหมด (0 = ว่าง หรือยังไม่ login) */
  items: number;
  /** ยอดรวมตามที่ server คิด */
  total: number;
}

const EMPTY: CartCount = { items: 0, total: 0 };

/**
 * จำนวนชิ้นและยอดในตะกร้าใบที่ใช้อยู่ — ใช้กับตัวเลขบนแท็บ "ตะกร้า" และแถบสรุปในหน้าเมนู
 *
 * โหลดใหม่เมื่อเปลี่ยนหน้า (key) เมื่อตะกร้าเปลี่ยน (CART_UPDATED) และเมื่อ login/logout
 * แค่แสดงผล — ยอดจริงตอนจ่ายคิดที่ server ใหม่ทุกครั้ง (BUSINESS_RULES.md ข้อ 2)
 */
export function useCartCount(mode: CartMode, key: string): CartCount {
  const [count, setCount] = useState<CartCount>(EMPTY);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!getToken()) {
        if (!cancelled) setCount(EMPTY);
        return;
      }
      try {
        const res = await fetch(cartUrl("", mode), { headers: authHeaders() });
        if (!res.ok) {
          if (!cancelled) setCount(EMPTY);
          return;
        }
        const cart = (await res.json()) as CartResponse;
        const items = (cart.items ?? []).reduce((sum, item) => sum + item.quantity, 0);
        if (!cancelled) setCount({ items, total: cart.totalAmount ?? 0 });
      } catch {
        /* เชื่อมต่อไม่ได้ — คงตัวเลขเดิมไว้ หน้าตะกร้าจะบอกข้อผิดพลาดเอง */
      }
    };
    void load();
    window.addEventListener(CART_UPDATED, load);
    window.addEventListener("userStatusChanged", load);
    return () => {
      cancelled = true;
      window.removeEventListener(CART_UPDATED, load);
      window.removeEventListener("userStatusChanged", load);
    };
  }, [mode, key]);

  return count;
}
