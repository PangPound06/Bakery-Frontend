import { getOrderMode } from "@/lib/auth";

/**
 * ตะกร้าแยกสองใบตามโหมดที่ลูกค้าเลือก — ออนไลน์ / ทานในร้าน
 *
 * ค่าต้องตรงกับ backend: CartMode.java (tb_cart.cart_mode)
 */
export type CartMode = "online" | "dinein";

export const currentCartMode = (): CartMode => (getOrderMode() === "dinein" ? "dinein" : "online");

/**
 * URL ของ /api/cart ของตะกร้าใบหนึ่ง
 *
 * @param path ต่อท้าย /api/cart เช่น "/add", "/clear" หรือ "" (ดูตะกร้า)
 * @param mode ตะกร้าใบไหน — ไม่ระบุ = ตามโหมดที่ลูกค้าเลือกอยู่
 */
export const cartUrl = (path = "", mode: CartMode = currentCartMode()) =>
  `${process.env.NEXT_PUBLIC_API_URL}/api/cart${path}?mode=${mode}`;

/** หน้าตะกร้าของแต่ละโหมด — ทานในร้าน: ตะกร้า = รอบที่กำลังสั่ง (เลือกเมนูที่ /dine-in) */
export const CART_PAGE: Record<CartMode, string> = {
  online: "/cart",
  dinein: "/dine-in/round",
};

/** หน้าเมนูของแต่ละโหมด — ทานในร้านใช้เมนูของโต๊ะ (เช็กเวลาบุฟเฟต์/จำนวนก่อนเพิ่ม) */
export const MENU_PAGE: Record<CartMode, string> = {
  online: "/menu",
  dinein: "/dine-in",
};

/** ตะกร้าเปลี่ยน (เพิ่ม/แก้/ลบ/ล้าง/จ่ายแล้ว) — ตัวเลขบนแถบนำทางฟัง event นี้ */
export const CART_UPDATED = "cartUpdated";

/** บอกทุกจุดที่แสดงจำนวนในตะกร้าให้โหลดใหม่ */
export const notifyCartUpdated = () => window.dispatchEvent(new Event(CART_UPDATED));
