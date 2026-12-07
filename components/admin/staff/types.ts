/** ชนิดข้อมูลของหน้า User Management — ตรงกับ backend StaffView / StaffController */

export interface Staff {
  id: number;
  email: string;
  fullname: string;
  role: string;
  status: "active" | "inactive";
  branchId: number | null;
  branchName: string | null;
}

/** คนที่เปิดหน้าอยู่ — ใช้ซ่อน/แสดงปุ่ม (backend ตรวจสิทธิ์ซ้ำทุกคำขอ) */
export interface Viewer {
  id: number;
  owner: boolean;
}

export interface Branch {
  id: number;
  name: string;
  active: boolean;
}

/** "all" = ทุกสาขา · "none" = ยังไม่ระบุสาขา · ตัวเลข = id สาขา */
export type BranchKey = "all" | "none" | `${number}`;

export interface StaffCounts {
  /** จำนวนต่อตำแหน่ง ภายในสาขาที่เลือก */
  byRole: Record<string, number>;
  roleTotal: number;
  /** จำนวนต่อสาขาทั้งร้าน */
  byBranch: Record<string, number>;
  unassigned: number;
}

export interface StaffPage {
  items: Staff[];
  page: number;
  totalPages: number;
  totalElements: number;
  viewer: Viewer | null;
}

export interface StaffForm {
  fullname: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: string;
  branchId: number | null;
}

export const PAGE_SIZE = 10;
export const MIN_PASSWORD = 6;
export const COMPANY_DOMAIN = "@empbakery.com";
