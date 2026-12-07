import type { NavIconName } from "@/components/layout/NavIcon";
import { trackHref } from "@/lib/delivery";

/**
 * การแจ้งเตือนแต่ละชนิด: ขั้นตอนตามลำดับ + ข้อความของแต่ละขั้น
 *
 * backend ส่งมาแค่ kind + stage (ดู my-project notification/NotificationRules) — เลขขั้นตอนและข้อความอยู่ที่นี่ที่เดียว
 * ข้อความเป็นภาษาไทย แปลตอนแสดงผลด้วย t()
 */
export type NotificationKind = "order" | "cancel_request" | "reservation" | "dine_in_round";

export interface AppNotification {
  id: number;
  kind: NotificationKind;
  stage: string;
  refId: number | null;
  refCode: string | null;
  /** order: pickup/delivery · จองโต๊ะ/ทานที่ร้าน: เลขโต๊ะ */
  detail: string | null;
  read: boolean;
  createdAt: string | null;
}

export type StageTone = "progress" | "success" | "danger";

interface StageDef {
  /** ข้อความขั้นตอน */
  label: string;
  /** ข้อความแทนเมื่อ order เป็นแบบมารับที่ร้าน (ถ้าต่างจากจัดส่ง) */
  pickupLabel?: string;
  /** ลำดับขั้นในแถบ (เริ่ม 1) — ไม่มี = จบแบบไม่สำเร็จ ไม่แสดงแถบ */
  step?: number;
  tone?: StageTone;
}

interface KindDef {
  title: string;
  icon: NavIconName;
  href: string;
  totalSteps: number;
  stages: Record<string, StageDef>;
}

export const KINDS: Record<NotificationKind, KindDef> = {
  order: {
    title: "คำสั่งซื้อ #{code}",
    icon: "bag",
    href: "/user/orders",
    totalSteps: 5,
    stages: {
      payment_review: { label: "แจ้งโอนแล้ว รอร้านตรวจสอบยอด", step: 1 },
      paid: { label: "ชำระเงินสำเร็จ", step: 1 },
      confirmed: { label: "ร้านยืนยันคำสั่งซื้อแล้ว", step: 2 },
      preparing: { label: "ร้านกำลังเตรียมสินค้า", step: 3 },
      shipping: { label: "กำลังจัดส่ง", pickupLabel: "พร้อมให้มารับที่ร้านแล้ว", step: 4 },
      delivered: { label: "จัดส่งสำเร็จ", pickupLabel: "รับสินค้าเรียบร้อย", step: 5, tone: "success" },
      payment_rejected: { label: "ยอดโอนไม่ผ่านการตรวจสอบ", tone: "danger" },
      cancelled: { label: "คำสั่งซื้อถูกยกเลิก", tone: "danger" },
    },
  },
  cancel_request: {
    title: "คำขอยกเลิก #{code}",
    icon: "orders",
    href: "/user/orders",
    totalSteps: 2,
    stages: {
      requested: { label: "ส่งคำขอแล้ว รอร้านพิจารณา", step: 1 },
      approved: { label: "อนุมัติคำขอยกเลิกแล้ว", step: 2, tone: "success" },
      rejected: { label: "คำขอยกเลิกไม่ได้รับอนุมัติ", step: 2, tone: "danger" },
    },
  },
  reservation: {
    title: "การจองโต๊ะ #{code}",
    icon: "calendar",
    href: "/user/reservations",
    totalSteps: 3,
    stages: {
      requested: { label: "ส่งคำขอจองแล้ว รอร้านยืนยัน", step: 1 },
      confirmed: { label: "ร้านยืนยันการจองแล้ว", step: 2 },
      completed: { label: "ใช้บริการเรียบร้อย", step: 3, tone: "success" },
      cancelled: { label: "การจองถูกยกเลิก", tone: "danger" },
    },
  },
  dine_in_round: {
    title: "รอบอาหาร โต๊ะ {table}",
    icon: "table",
    href: "/dine-in/bill",
    totalSteps: 4,
    stages: {
      sent: { label: "ส่งรายการเข้าครัวแล้ว", step: 1 },
      preparing: { label: "ครัวกำลังทำ", step: 2 },
      ready: { label: "พร้อมเสิร์ฟ", step: 3 },
      served: { label: "เสิร์ฟแล้ว", step: 4, tone: "success" },
      cancelled: { label: "รอบนี้ถูกยกเลิก", tone: "danger" },
    },
  },
};

export interface NotificationView {
  /** ข้อความภาษาไทย (ยังไม่แปล) + ค่าที่ต้องแทนในข้อความ */
  title: string;
  titleVars: Record<string, string>;
  label: string;
  icon: NavIconName;
  href: string;
  step: number | null;
  totalSteps: number;
  tone: StageTone;
}

/** แปลงการแจ้งเตือนเป็นสิ่งที่หน้าจอต้องแสดง — ชนิด/ขั้นตอนที่ไม่รู้จัก (backend ใหม่กว่า) คืน null ไม่แสดง */
export function describe(n: AppNotification): NotificationView | null {
  const kind = KINDS[n.kind];
  const stage = kind?.stages[n.stage];
  if (!kind || !stage) return null;
  const pickup = n.kind === "order" && n.detail === "pickup";
  // "กำลังจัดส่ง" ของออเดอร์แบบจัดส่ง → ไปหน้าติดตามบนแผนที่ตรง ๆ
  const trackCode = n.kind === "order" && n.stage === "shipping" && !pickup ? n.refCode : null;
  return {
    title: kind.title,
    titleVars: { code: n.refCode ?? "", table: n.detail ?? "" },
    label: pickup && stage.pickupLabel ? stage.pickupLabel : stage.label,
    icon: kind.icon,
    href: trackCode ? trackHref(trackCode) : kind.href,
    step: stage.step ?? null,
    totalSteps: kind.totalSteps,
    tone: stage.tone ?? "progress",
  };
}
