import { DEPARTMENTS, ROLES, roleMeta } from "./roles";
import type { StaffCounts } from "./types";

/** ตัวกรองตำแหน่ง (นับภายในสาขาที่เลือก) — เรียงตามฝ่าย แสดงเฉพาะตำแหน่งที่มีคน */
export default function RoleTabs({ counts, selected, onSelect }: {
  counts: StaffCounts | null;
  selected: string;
  onSelect: (role: string) => void;
}) {
  const byRole = counts?.byRole ?? {};
  const known = DEPARTMENTS.flatMap((d) => ROLES.filter((r) => r.department === d.key).map((r) => r.value));
  const roles = [...known.filter((r) => byRole[r]), ...Object.keys(byRole).filter((r) => !known.includes(r))];

  const chip = (value: string, text: string, count: number) => (
    <button
      key={value}
      onClick={() => onSelect(value)}
      aria-pressed={selected === value}
      className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
        selected === value ? "bg-amber-600 text-white" : "bg-white text-amber-700 border border-amber-200 hover:border-amber-400"
      }`}
    >
      {text} ({count})
    </button>
  );

  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {chip("all", "ทุกตำแหน่ง", counts?.roleTotal ?? 0)}
      {roles.map((r) => {
        const meta = roleMeta(r);
        return chip(r, `${meta.icon} ${meta.label}`, byRole[r]);
      })}
    </div>
  );
}
