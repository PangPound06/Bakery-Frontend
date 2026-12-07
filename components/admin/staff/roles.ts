/** ตำแหน่งพนักงาน — ค่า value ตรงกับ backend common/StaffRole (BUSINESS_RULES.md ข้อ 13) */

export type Department = "system" | "service" | "kitchen";

export interface RoleMeta {
  value: string;
  /** ชื่อสั้นบนป้าย */
  label: string;
  /** ชื่อเต็มในฟอร์ม */
  title: string;
  icon: string;
  badge: string;
  department: Department;
}

export const DEPARTMENTS: { key: Department; label: string }[] = [
  { key: "system", label: "⚙️ ระบบ" },
  { key: "service", label: "🏪 ฝ่ายหน้าร้าน (Service Team)" },
  { key: "kitchen", label: "🍳 ฝ่ายหลังร้าน (Kitchen Team)" },
];

export const ROLES: RoleMeta[] = [
  { value: "owner", label: "Owner", title: "เจ้าของร้าน (Owner)", icon: "👑", badge: "bg-yellow-100 text-yellow-800 border border-yellow-300", department: "system" },
  { value: "admin", label: "Admin", title: "ผู้ดูแลระบบ (Admin)", icon: "🧑🏼‍💻", badge: "bg-purple-100 text-purple-800", department: "system" },
  { value: "manager", label: "Manager", title: "ผู้จัดการร้าน (Manager)", icon: "🏪", badge: "bg-indigo-100 text-indigo-800", department: "service" },
  { value: "waiter", label: "Waiter", title: "พนักงานเสิร์ฟ (Waiter)", icon: "🍽️", badge: "bg-teal-100 text-teal-800", department: "service" },
  { value: "bartender", label: "Bartender", title: "พนักงานผสมเครื่องดื่ม (Bartender)", icon: "🍹", badge: "bg-cyan-100 text-cyan-800", department: "service" },
  { value: "cashier", label: "Cashier", title: "พนักงานแคชเชียร์ (Cashier)", icon: "💰", badge: "bg-emerald-100 text-emerald-800", department: "service" },
  // ไรเดอร์ส่งของให้ลูกค้าโดยตรง (หน้า Delivery) จึงอยู่ฝ่ายหน้าร้าน
  { value: "rider", label: "Rider", title: "ไรเดอร์ส่งของ (Rider)", icon: "🛵", badge: "bg-lime-100 text-lime-800", department: "service" },
  { value: "chef", label: "Chef", title: "เชฟ (Chef)", icon: "👨‍🍳", badge: "bg-red-100 text-red-800", department: "kitchen" },
  { value: "commis_chef", label: "Commis Chef", title: "ผู้ช่วยกุ๊ก (Commis Chef)", icon: "🔪", badge: "bg-orange-100 text-orange-800", department: "kitchen" },
  { value: "steward", label: "Steward", title: "พนักงานทำความสะอาด (Steward)", icon: "🧹", badge: "bg-green-100 text-green-800", department: "kitchen" },
];

export const OWNER = "owner";

const UNKNOWN: Omit<RoleMeta, "value" | "label" | "title"> = { icon: "👤", badge: "bg-gray-100 text-gray-700", department: "system" };

/** role ว่างของแถวเก่าแสดงเป็น admin (ตรงกับ backend) */
export function roleMeta(role: string | null | undefined): RoleMeta {
  const value = (role || "admin").toLowerCase();
  return ROLES.find((r) => r.value === value) ?? { ...UNKNOWN, value, label: value, title: value };
}

export const isOwnerRole = (role: string | null | undefined) => (role ?? "").toLowerCase() === OWNER;
