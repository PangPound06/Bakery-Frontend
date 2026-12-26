import type { BranchScope, BranchValue } from "./useBranchScope";

interface Props {
  scope: BranchScope | null;
  value: BranchValue;
  onChange: (value: BranchValue) => void;
}

/** เลือกดูคำสั่งซื้อทีละสาขา — พนักงานประจำสาขาเลือกไม่ได้ จึงบอกแค่ว่ากำลังดูของสาขาไหน */
export default function BranchFilter({ scope, value, onChange }: Props) {
  if (!scope) return null;

  if (scope.restrictedBranchId !== null) {
    const own = scope.branches.find((b) => b.id === scope.restrictedBranchId);
    return (
      <p className="m-0 mb-6 rounded-2xl bg-white px-4 py-3 text-sm text-amber-800 shadow-md">
        🏪 สาขาของคุณ: <span className="font-semibold">{own?.name ?? "-"}</span>
        <span className="text-gray-500"> · เห็นเฉพาะคำสั่งซื้อของสาขานี้และที่ไม่ระบุสาขา</span>
      </p>
    );
  }

  return (
    <label className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 shadow-md">
      <span className="text-sm font-semibold text-amber-800">🏪 สาขา:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as BranchValue)}
        className="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-400 sm:max-w-xs"
      >
        <option value="all">ทุกสาขา</option>
        {scope.branches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
            {b.active ? "" : " (ปิดใช้งาน)"}
          </option>
        ))}
        <option value="none">ไม่ระบุสาขา</option>
      </select>
    </label>
  );
}
