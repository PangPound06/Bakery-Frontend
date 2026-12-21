/** ชนิดข้อมูลและค่าคงที่ของหน้า Supplier — ตรงกับ backend PurchaseOrderEntity / SupplyItemEntity / PurchaseReport / SupplierEntity */

export interface Supplier {
  id: number;
  name: string;
  contactName: string;
  phone: string;
  email: string | null;
  taxId: string | null;
  address: string | null;
  category: string;
  paymentTerms: string;
  status: "active" | "suspended";
  note: string | null;
  createdAt: string;
}

export type SupplierForm = Pick<Supplier, "name" | "contactName" | "phone" | "category" | "paymentTerms"> & {
  email: string;
  taxId: string;
  address: string;
  note: string;
};

/** ของที่ร้านซื้อ (tb_supply_items) */
export interface SupplyItem {
  id: number;
  name: string;
  unit: string;
  category: string;
  active: boolean;
}

export type SupplyItemForm = Pick<SupplyItem, "name" | "unit" | "category">;

export interface PurchaseOrderLine {
  id: number;
  supplyItemId: number;
  itemName: string;
  unit: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export type PoStatus = "pending" | "confirmed" | "delivered" | "rejected";
export type PoPayment = "unpaid" | "paid" | "cancelled";

export interface PurchaseOrder {
  id: number;
  supplierId: number;
  supplierName: string;
  poCode: string;
  lines: PurchaseOrderLine[];
  total: number;
  status: PoStatus;
  paymentStatus: PoPayment;
  note: string | null;
  createdAt: string;
  receivedAt: string | null;
  /** YYYY-MM-DD — ตั้งตอนรับของ */
  dueDate: string | null;
  paidAt: string | null;
}

/** บรรทัดในฟอร์ม PO — ค่าเป็นข้อความระหว่างพิมพ์ */
export interface LineDraft {
  key: string;
  supplyItemId: number | null;
  qty: string;
  unitPrice: string;
}

export interface PurchaseReport {
  from: string;
  to: string;
  receivedTotal: number;
  receivedPoCount: number;
  onOrderTotal: number;
  bySupplier: { supplierId: number; supplierName: string; total: number; poCount: number }[];
  byItem: {
    supplyItemId: number;
    name: string;
    unit: string;
    category: string | null;
    qty: number;
    total: number;
    avgPrice: number;
    lastPrice: number;
    lastSupplier: string;
    lastOrderedOn: string;
  }[];
  byMonth: { month: string; total: number }[];
}

export interface DateRange {
  from: string;
  to: string;
}

export type SupplierTab = "list" | "po" | "invoice" | "items" | "report";

export const CATEGORIES = ["วัตถุดิบ", "บรรจุภัณฑ์", "อุปกรณ์"] as const;
export const PAYMENT_TERMS = ["ชำระทันที", "Net 15 วัน", "Net 30 วัน", "Net 45 วัน"] as const;
export const UNITS = ["กก.", "กรัม", "ลิตร", "มล.", "ฟอง", "ถุง", "กล่อง", "ใบ", "ชิ้น", "แพ็ค", "ก้อน"] as const;

export const EMPTY_SUPPLIER_FORM: SupplierForm = {
  name: "",
  contactName: "",
  phone: "",
  email: "",
  taxId: "",
  address: "",
  category: CATEGORIES[0],
  paymentTerms: "Net 30 วัน",
  note: "",
};

/** หน่วยเริ่มว่าง — ให้แอดมินกดเลือกเอง ไม่ติดค่า กก. ไว้ก่อน */
export const EMPTY_ITEM_FORM: SupplyItemForm = { name: "", unit: "", category: CATEGORIES[0] };
