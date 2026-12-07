import type { Branch, BranchKey, StaffCounts } from "./types";

/**
 * พนักงานแยกตามสาขา — การ์ดละสาขา กดเพื่อดูเฉพาะพนักงานสาขานั้น
 * เลื่อนแนวนอนได้เมื่อมีหลายสาขา (จอเล็ก)
 */
export default function BranchStrip({ branches, counts, selected, onSelect }: {
  branches: Branch[];
  counts: StaffCounts | null;
  selected: BranchKey;
  onSelect: (branch: BranchKey) => void;
}) {
  const byBranch = counts?.byBranch ?? {};
  const unassigned = counts?.unassigned ?? 0;
  const total = Object.values(byBranch).reduce((s, n) => s + n, 0) + unassigned;

  const cards: { key: BranchKey; icon: string; name: string; count: number; note?: string }[] = [
    { key: "all", icon: "🏢", name: "ทุกสาขา", count: total },
    ...branches.map((b) => ({
      key: `${b.id}` as BranchKey,
      icon: "📍",
      name: b.name,
      count: byBranch[b.id] ?? 0,
      note: b.active ? undefined : "สาขาปิดอยู่",
    })),
    ...(unassigned > 0 || selected === "none"
      ? [{ key: "none" as BranchKey, icon: "❔", name: "ยังไม่ระบุสาขา", count: unassigned }]
      : []),
  ];

  return (
    <nav aria-label="ดูพนักงานตามสาขา" className="mb-5 -mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto">
      <div className="flex gap-2 md:gap-3 w-max md:w-auto md:flex-wrap">
        {cards.map((c) => {
          const active = c.key === selected;
          return (
            <button
              key={c.key}
              onClick={() => onSelect(c.key)}
              aria-pressed={active}
              className={`min-w-36 max-w-56 text-left rounded-xl border px-3 py-2.5 transition-colors ${
                active ? "bg-amber-500 border-amber-500 text-white shadow-sm" : "bg-white border-amber-100 text-amber-900 hover:border-amber-300"
              }`}
            >
              <p className="text-xs font-medium truncate">
                <span className="mr-1">{c.icon}</span>
                {c.name}
              </p>
              <p className={`text-lg font-bold leading-tight ${active ? "text-white" : "text-amber-700"}`}>
                {c.count} <span className="text-xs font-normal">คน</span>
              </p>
              {c.note && <p className={`text-[11px] ${active ? "text-amber-100" : "text-gray-400"}`}>{c.note}</p>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
