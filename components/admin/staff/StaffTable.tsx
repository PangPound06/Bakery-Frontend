import { Badge, EmptyState } from "@/components/admin/shared/ui";
import { canDelete, canEdit, canToggleStatus, deleteBlockedReason } from "./permissions";
import { roleMeta } from "./roles";
import type { BranchKey, Staff, Viewer } from "./types";
import { useStackTable } from "@/components/admin/shared/useStackTable";

const TH = "px-4 md:px-5 py-3 text-xs md:text-sm font-medium whitespace-nowrap";
const TD = "px-4 md:px-5 py-3";
const ICON_BTN = "size-9 grid place-items-center rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed";

const STATUS = {
  active: { label: "✓ Active", className: "bg-green-100 text-green-700" },
  inactive: { label: "✗ Inactive", className: "bg-red-100 text-red-700" },
};

/** ตารางพนักงาน — ปุ่มแสดงตามสิทธิ์ของคนที่เปิดหน้า · กดชื่อสาขาเพื่อดูพนักงานสาขานั้น */
export default function StaffTable({ items, viewer, onBranch, onEdit, onToggle, onDelete }: {
  items: Staff[];
  viewer: Viewer | null;
  onBranch: (branch: BranchKey) => void;
  onEdit: (s: Staff) => void;
  onToggle: (s: Staff) => void;
  onDelete: (s: Staff) => void;
}) {
  const stackRef = useStackTable();
  if (items.length === 0) return <EmptyState icon="👥" text="ไม่พบพนักงาน" />;

  return (
    <div ref={stackRef} className="overflow-x-auto">
      <table className="stack-table w-full min-w-[760px]">
        <thead className="bg-amber-600 text-white">
          <tr>
            <th className={`${TH} text-left`}>ชื่อ</th>
            <th className={`${TH} text-center`}>ตำแหน่ง</th>
            <th className={`${TH} text-left`}>สาขา</th>
            <th className={`${TH} text-center`}>สถานะ</th>
            <th className={`${TH} text-center`}>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {items.map((s) => {
            const role = roleMeta(s.role);
            const status = STATUS[s.status] ?? STATUS.inactive;
            const self = viewer?.id === s.id;
            return (
              <tr key={s.id} className={`border-b border-gray-100 ${self ? "bg-amber-50/60" : "hover:bg-gray-50"}`}>
                <td className={TD}>
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="size-9 md:size-10 shrink-0 rounded-full bg-blue-100 text-blue-600 grid place-items-center font-semibold">
                      {(s.fullname || s.email).charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm md:text-base font-medium text-gray-900 truncate max-w-[16rem]">
                        {s.fullname || "ไม่ระบุชื่อ"}
                        {self && <span className="ml-2 text-xs font-normal text-amber-700">(คุณ)</span>}
                      </p>
                      <p className="text-xs text-amber-800 truncate max-w-[16rem]">{s.email}</p>
                    </div>
                  </div>
                </td>
                <td className={`${TD} text-center`}>
                  <Badge className={role.badge}>{role.icon} {role.label}</Badge>
                </td>
                <td className={TD}>
                  {s.branchId !== null && s.branchName ? (
                    <button
                      onClick={() => onBranch(`${s.branchId}` as BranchKey)}
                      title={`ดูพนักงานสาขา ${s.branchName}`}
                      className="inline-flex items-center gap-1 max-w-[12rem] px-2.5 py-1 rounded-full border border-amber-200 bg-white text-xs text-amber-800 hover:bg-amber-50 hover:border-amber-400"
                    >
                      <span aria-hidden>📍</span>
                      <span className="truncate">{s.branchName}</span>
                      <span aria-hidden className="text-amber-400">›</span>
                    </button>
                  ) : (
                    <button onClick={() => onBranch("none")} title="ดูพนักงานที่ยังไม่ระบุสาขา"
                      className="text-xs text-gray-400 hover:text-amber-700 hover:underline">
                      ยังไม่ระบุสาขา
                    </button>
                  )}
                </td>
                <td className={`${TD} text-center`}>
                  {canToggleStatus(viewer, s) ? (
                    <button onClick={() => onToggle(s)} title="เปิด/ปิดใช้บัญชี" className="hover:opacity-75">
                      <Badge className={status.className}>{status.label} ▾</Badge>
                    </button>
                  ) : (
                    <Badge className={status.className}>{status.label}</Badge>
                  )}
                </td>
                <td className={TD}>
                  <div className="flex justify-center gap-1">
                    <button onClick={() => onEdit(s)} disabled={!canEdit(viewer, s)} aria-label="แก้ไข"
                      title={canEdit(viewer, s) ? "แก้ไข" : "แก้ไขได้เฉพาะบัญชีของตัวเอง"}
                      className={`${ICON_BTN} text-blue-600 hover:bg-blue-50`}>
                      ✏️
                    </button>
                    <button onClick={() => onDelete(s)} disabled={!canDelete(viewer, s)} aria-label="ลบ"
                      title={canDelete(viewer, s) ? "ลบบัญชี" : deleteBlockedReason(viewer, s)}
                      className={`${ICON_BTN} text-red-600 hover:bg-red-50`}>
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
