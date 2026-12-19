import { dateLocale } from "@/lib/i18n";

export interface ProductOption {
  name: string;
  extraPrice: number;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  image: string;
  type: string;
  description: string;
  stockQuantity: number;
  isAvailable: boolean;
  options?: string | null;
}

export type CakeSize = "slice" | "1lb" | "2lb";

export const CAKE_SIZES: readonly CakeSize[] = ["slice", "1lb", "2lb"];

/** ขนาดเค้ก: deduct = ตัดสต็อกกี่ชิ้น, multiplier = คูณราคาต่อชิ้น */
export const cakeSizeConfig: Record<CakeSize, { label: string; deduct: number; multiplier: number }> = {
  slice: { label: "แบบชิ้น", deduct: 1, multiplier: 1 },
  "1lb": { label: "1 ปอนด์ (8 ชิ้น)", deduct: 8, multiplier: 8 },
  "2lb": { label: "2 ปอนด์ (16 ชิ้น)", deduct: 16, multiplier: 16 },
};

/** หมายเหตุต่อสินค้ายาวได้เท่านี้ (เท่าคอลัมน์ note ฝั่ง server) */
export const ITEM_NOTE_MAX = 200;

/** สินค้าทำสด (สต็อก 9999) สั่งได้สูงสุดเท่านี้ต่อครั้ง */
export const FRESH_MAX_QTY = 10;

/** เหลือเท่านี้หรือน้อยกว่า = แสดงจำนวนคงเหลือเป็นสีแดง */
export const LOW_STOCK_WARNING = 5;

export const formatPrice = (price: number) =>
  price.toLocaleString(dateLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** ข้อมูลและคำสั่งที่การ์ดสินค้าทั้งสองแบบ (มือถือ/iPad และจอคอม) ใช้ร่วมกัน — ตรรกะอยู่ที่ ProductDetail ที่เดียว */
export interface ProductDetailView {
  product: Product;
  categoryIcon: string;
  categoryLabel: string;
  unit: string;
  fresh: boolean;
  isOutOfStock: boolean;
  isCake: boolean;
  hasOptions: boolean;
  productOptions: ProductOption[];
  selectedOption: ProductOption | null;
  onSelectOption: (option: ProductOption) => void;
  cakeSize: CakeSize;
  onSelectCakeSize: (size: CakeSize) => void;
  pricePerOrder: number;
  /** ทานบุฟเฟต์ที่ร้าน — แสดง "รวมในบุฟเฟต์" แทนราคาทุกจุด */
  buffet: boolean;
  quantity: number;
  maxQuantity: number;
  setQuantity: (quantity: number) => void;
  error: string;
  isFavorite: boolean;
  togglingFav: boolean;
  onToggleFavorite: () => void;
  blockOnline: boolean;
  adding: boolean;
  added: boolean;
  needsOption: boolean;
  cannotAdd: boolean;
  addLabel: string;
  /** หมายเหตุถึงร้านของรายการนี้ — ส่งไปพร้อมตอนเพิ่มลงตะกร้า */
  note: string;
  onNoteChange: (note: string) => void;
  onAddToCart: () => void;
  onBack: () => void;
}
