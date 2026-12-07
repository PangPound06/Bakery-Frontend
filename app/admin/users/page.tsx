"use client";

import { useState } from "react";
import BranchStrip from "@/components/admin/staff/BranchStrip";
import RoleTabs from "@/components/admin/staff/RoleTabs";
import StaffFormModal from "@/components/admin/staff/StaffFormModal";
import StaffSkeleton from "@/components/admin/staff/StaffSkeleton";
import StaffTable from "@/components/admin/staff/StaffTable";
import { canCreate } from "@/components/admin/staff/permissions";
import { confirmDeleteStaff, confirmToggleStatus } from "@/components/admin/staff/staffActions";
import type { Staff } from "@/components/admin/staff/types";
import { useStaffDirectory } from "@/components/admin/staff/useStaffDirectory";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT } from "@/components/admin/shared/ui";
import { useRequireAdmin } from "@/lib/useRequireAdmin";

/** โมดัลที่เปิดอยู่: เพิ่มพนักงาน (staff ว่าง) หรือแก้ไขคนที่เลือก */
type FormState = { staff?: Staff } | null;

/**
 * จัดการพนักงาน — BUSINESS_RULES.md ข้อ 13
 * Owner มีคนเดียวและจัดการได้ทุกคน · ตำแหน่งอื่นจัดการได้แค่บัญชีตัวเอง · ดูพนักงานแยกตามสาขาได้
 * หน้าหลังร้าน: ชุดสี amber/gray และภาษาไทยเสมอ (ข้อ 7)
 */
export default function UserManagementPage() {
  useRequireAdmin();
  const dir = useStaffDirectory();
  const [form, setForm] = useState<FormState>(null);

  if (dir.loading) return <StaffSkeleton />;

  const viewer = dir.list?.viewer ?? null;
  const { list, filters } = dir;
  const selectedBranch = filters.branch === "all" || filters.branch === "none"
    ? null
    : dir.branches.find((b) => `${b.id}` === filters.branch) ?? null;
  const branchTitle = filters.branch === "none" ? "ยังไม่ระบุสาขา" : selectedBranch?.name;

  const toggle = async (s: Staff) => {
    if (await confirmToggleStatus(s)) dir.reload();
  };
  const remove = async (s: Staff) => {
    if (await confirmDeleteStaff(s, viewer?.id === s.id)) dir.reload();
  };

  return (
    <div className="min-h-screen bg-amber-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-amber-800 flex items-center gap-2">👥 User Management</h1>
            <p className="text-amber-600 mt-1 text-sm md:text-base">
              จัดการพนักงานและสาขาที่ประจำ
              {!viewer?.owner && " · คุณจัดการได้เฉพาะบัญชีของตัวเอง"}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
            <button onClick={dir.reload} className={BTN_SECONDARY}>
              <i className="fa-solid fa-rotate-right mr-2" />
              รีเฟรช
            </button>
            {canCreate(viewer) && (
              <button onClick={() => setForm({})} className={BTN_PRIMARY}>+ เพิ่มพนักงาน</button>
            )}
          </div>
        </header>

        <BranchStrip branches={dir.branches} counts={dir.counts} selected={filters.branch} onSelect={dir.setBranch} />

        {branchTitle && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-4 py-2.5">
            <p className="text-sm text-amber-900">
              กำลังดูพนักงาน{filters.branch === "none" ? "ที่" : "สาขา"} <b>{branchTitle}</b> · {list?.totalElements ?? 0} คน
            </p>
            <button onClick={() => dir.setBranch("all")} className="text-sm text-amber-700 hover:underline">ดูทุกสาขา</button>
          </div>
        )}

        <input
          type="search"
          aria-label="ค้นหาพนักงาน"
          placeholder="🔍 ค้นหาชื่อหรืออีเมล"
          value={dir.search}
          onChange={(e) => dir.setSearch(e.target.value)}
          className={`${INPUT} mb-4 py-3`}
        />

        <RoleTabs counts={dir.counts} selected={filters.role} onSelect={dir.setRole} />

        {dir.error && (
          <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">โหลดข้อมูลไม่สำเร็จ: {dir.error}</p>
        )}

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <StaffTable
            items={list?.items ?? []}
            viewer={viewer}
            onBranch={dir.setBranch}
            onEdit={(staff) => setForm({ staff })}
            onToggle={toggle}
            onDelete={remove}
          />
        </div>

        {list && list.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 mt-4 text-sm">
            <span className="text-amber-700">
              ทั้งหมด {list.totalElements} คน · หน้า {list.page + 1}/{list.totalPages}
            </span>
            <div className="flex gap-2">
              <button onClick={() => dir.setPage(list.page - 1)} disabled={list.page <= 0} className={`${BTN_SECONDARY} py-1.5`}>
                ← ก่อนหน้า
              </button>
              <button onClick={() => dir.setPage(list.page + 1)} disabled={list.page >= list.totalPages - 1} className={`${BTN_SECONDARY} py-1.5`}>
                ถัดไป →
              </button>
            </div>
          </div>
        )}
      </div>

      {form && (
        <StaffFormModal
          staff={form.staff}
          viewer={viewer}
          branches={dir.branches}
          defaultBranchId={selectedBranch?.id ?? null}
          onClose={() => setForm(null)}
          onSaved={dir.reload}
        />
      )}
    </div>
  );
}
