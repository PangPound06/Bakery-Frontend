export interface CartItem {
  id: number;
  productId: number;
  email: string;
  productName: string;
  quantity: number;
  price: number;
  subtotal: number;
  category: string;
  image: string;
  stock: number;
  selectedOption?: string | null;
  /** หมายเหตุของลูกค้าต่อรายการ (null = ไม่มี) */
  note?: string | null;
}

export interface CartResponse {
  items: CartItem[];
  totalAmount: number;
  totalItems: number;
}
