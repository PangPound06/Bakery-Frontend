import { isOwnerRole } from "./roles";
import type { Staff, Viewer } from "./types";

/**
 * สิทธิ์บนหน้าจอ — ตรงกับ backend StaffService (BUSINESS_RULES.md ข้อ 13) ใช้แค่ซ่อน/ปิดปุ่ม
 * Owner จัดการได้ทุกคน · ตำแหน่งอื่นจัดการได้แค่บัญชีตัวเอง · บัญชี Owner ลบ/ปิดใช้ไม่ได้
 */

const isSelf = (viewer: Viewer | null, s: Staff) => viewer?.id === s.id;
const isOwner = (viewer: Viewer | null) => viewer?.owner === true;

export const canCreate = (viewer: Viewer | null) => isOwner(viewer);

export const canEdit = (viewer: Viewer | null, s: Staff) => isOwner(viewer) || isSelf(viewer, s);

/** ตำแหน่ง / สาขา */
export const canAssign = (viewer: Viewer | null) => isOwner(viewer);

export const canChangePassword = (viewer: Viewer | null, s: Staff) => isSelf(viewer, s);

export const canToggleStatus = (viewer: Viewer | null, s: Staff) => isOwner(viewer) && !isOwnerRole(s.role);

export const canDelete = (viewer: Viewer | null, s: Staff) =>
  !isOwnerRole(s.role) && (isOwner(viewer) || isSelf(viewer, s));

/** เหตุผลที่ลบไม่ได้ (tooltip ของปุ่มที่ปิดอยู่) */
export const deleteBlockedReason = (viewer: Viewer | null, s: Staff) =>
  isOwnerRole(s.role)
    ? isSelf(viewer, s)
      ? "Owner ต้องเปลี่ยนเป็นตำแหน่งอื่นก่อนจึงลบบัญชีตัวเองได้"
      : "บัญชี Owner ลบไม่ได้"
    : "ลบได้เฉพาะบัญชีของตัวเอง";
