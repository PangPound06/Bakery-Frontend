import { getOrderMode } from "@/lib/auth";

/**
 * ตะกร้าแยกสองใบตามโหมดที่ลูกค้าเลือก — ออนไลน์ / ทานในร้าน
 *
 * ค่าต้องตรงกับ backend: CartMode.java (tb_cart.cart_mode)
 */
export type CartMode = "online" | "dinein";

export const currentCartMode = (): CartMode => (getOrderMode() === "dinein" ? "dinein" : "online");

/** สาขาที่นั่งทาน — ค่าเดียวกับ DINE_KEYS.branch (lib/dineIn) */
const DINE_BRANCH_KEY = "dineBranchId";

/**
 * URL ของ /api/cart ของตะกร้าใบหนึ่ง
 *
 * @param path ต่อท้าย /api/cart เช่น "/add", "/clear" หรือ "" (ดูตะกร้า)
 * @param mode ตะกร้าใบไหน — ไม่ระบุ = ตามโหมดที่ลูกค้าเลือกอยู่
 */
export const cartUrl = (path = "", mode: CartMode = currentCartMode()) => {
  const branch = mode === "dinein" ? localStorage.getItem(DINE_BRANCH_KEY) : null;
  return `${process.env.NEXT_PUBLIC_API_URL}/api/cart${path}?mode=${mode}${branch ? `&branchId=${branch}` : ""}`;
};

/**
 * URL ของ /api/products ฝั่งลูกค้า — จำนวนที่เหลือตามสาขาที่จะได้ของจริง
 *
 * ทานที่ร้าน = ของสาขาที่นั่ง · ออนไลน์ = สาขาที่มีมากที่สุด (order หนึ่งใบออกจากสาขาเดียว · backend ProductStock)
 *
 * @param path ต่อท้าย /api/products เช่น "/category/cake"
 */
export const productsUrl = (path = "") => {
  const branch = currentCartMode() === "dinein" ? localStorage.getItem(DINE_BRANCH_KEY) : null;
  return `${process.env.NEXT_PUBLIC_API_URL}/api/products${path}${branch ? `?branch=${branch}` : ""}`;
};

/** หน้าตะกร้าของแต่ละโหมด — ทานในร้าน: ตะกร้า = รอบที่กำลังสั่ง (เลือกเมนูที่ /menu เหมือนออนไลน์) */
export const CART_PAGE: Record<CartMode, string> = {
  online: "/cart",
  dinein: "/dine-in/round",
};

/** ตะกร้าเปลี่ยน (เพิ่ม/แก้/ลบ/ล้าง/จ่ายแล้ว) — ตัวเลขบนแถบนำทางฟัง event นี้ */
export const CART_UPDATED = "cartUpdated";

/** บอกทุกจุดที่แสดงจำนวนในตะกร้าให้โหลดใหม่ */
export const notifyCartUpdated = () => window.dispatchEvent(new Event(CART_UPDATED));
