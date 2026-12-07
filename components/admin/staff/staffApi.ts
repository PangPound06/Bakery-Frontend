import { call, json } from "@/components/admin/shared/adminApi";
import type { Branch, BranchKey, Staff, StaffCounts, StaffPage, Viewer } from "./types";

/** API ของหน้า User Management (/api/admin/** — แอดมินเท่านั้น) */

export interface StaffQuery {
  page: number;
  size: number;
  role: string;
  search: string;
  branch: BranchKey;
}

export interface StaffPayload {
  fullname: string;
  role: string;
  branchId: number | null;
  email?: string;
  password?: string;
}

const staffOf = (body: Record<string, unknown>) => body.admin as Staff;

export const fetchStaffPage = ({ page, size, role, search, branch }: StaffQuery) => {
  const params = new URLSearchParams({ page: String(page), size: String(size), branch });
  if (role !== "all") params.set("role", role);
  if (search) params.set("search", search);
  return call(`/api/admin/page?${params}`, (body): StaffPage => ({
    items: (body.content ?? []) as Staff[],
    page: Number(body.page ?? 0),
    totalPages: Math.max(Number(body.totalPages ?? 1), 1),
    totalElements: Number(body.totalElements ?? 0),
    viewer: (body.viewer ?? null) as Viewer | null,
  }));
};

export const fetchStaffCounts = (branch: BranchKey) =>
  call(`/api/admin/role-counts?branch=${branch}`, (body): StaffCounts => ({
    byRole: (body.counts ?? {}) as Record<string, number>,
    roleTotal: Number(body.total ?? 0),
    byBranch: (body.byBranch ?? {}) as Record<string, number>,
    unassigned: Number(body.unassigned ?? 0),
  }));

/** ทุกสาขา (รวมที่ปิดอยู่ — พนักงานอาจยังประจำสาขานั้น) */
export const fetchBranches = () =>
  call("/api/store/branches/all", (body) => ((body.branches ?? []) as Branch[]).map(({ id, name, active }) => ({ id, name, active })));

export const createStaff = (payload: StaffPayload) => call("/api/admin/register", staffOf, json("POST", payload));

export const updateStaff = (id: number, payload: StaffPayload) => call(`/api/admin/${id}`, staffOf, json("PUT", payload));

export const toggleStaffStatus = (id: number) => call(`/api/admin/${id}/toggle-status`, staffOf, json("PUT"));

export const deleteStaff = (id: number) => call(`/api/admin/${id}`, () => true, json("DELETE"));
