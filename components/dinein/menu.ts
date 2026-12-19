import type { CartItem } from "@/types/cart";
import { FRESH_MAX_PER_PRODUCT, FRESH_STOCK, isPoundOption } from "@/components/cart/cartUtils";

/**
 * กติกาแก้จำนวนในรอบทานที่ร้าน (หน้าตะกร้า /dine-in/round)
 *
 * เลือกเมนูใช้หน้าเมนู/หน้าสินค้าชุดเดียวกับออนไลน์ — ProductDetail ใส่ลงตะกร้า cart_mode = dinein ตามโหมดที่เลือก
 */

/** จำนวนชิ้นต่อ 1 หน่วยของแถวในตะกร้า ("1 ปอนด์ (8 ชิ้น)" → 8) */
const piecesOf = (option?: string | null) => (option?.startsWith("2 ปอนด์") ? 16 : option?.startsWith("1 ปอนด์") ? 8 : 1);

/** ในรอบนี้มีสินค้านี้กี่หน่วย (ทุกตัวเลือกรวมกัน) */
const unitsInRound = (productId: number, items: CartItem[]) =>
  items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity, 0);

/** ในรอบนี้ใช้ stock สินค้านี้ไปกี่ชิ้น */
const piecesInRound = (productId: number, items: CartItem[]) =>
  items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity * piecesOf(i.selectedOption), 0);

/** ปุ่ม + ของแถวในรอบนี้กดได้ไหม — เค้กปอนด์เปลี่ยนจำนวนไม่ได้ (เลือกขนาดใหม่ที่หน้าสินค้า) */
export function rowCanIncrease(item: CartItem, items: CartItem[]) {
  if (isPoundOption(item.selectedOption)) return false;
  if (item.stock === FRESH_STOCK) return unitsInRound(item.productId, items) < FRESH_MAX_PER_PRODUCT;
  return piecesInRound(item.productId, items) < item.stock;
}
