import { formatBaht, isFinal, isOutstanding, isOverdue, sumTotal } from "./format";
import { StatCard } from "@/components/admin/shared/ui";
import type { PurchaseOrder, Supplier } from "./types";

/** สรุปบนสุดของหน้า: Supplier · PO ที่รอรับของ · หนี้ค้างจ่าย */
export default function KpiCards({ suppliers, pos }: { suppliers: Supplier[]; pos: PurchaseOrder[] }) {
  const open = pos.filter((p) => !isFinal(p));
  const outstanding = pos.filter(isOutstanding);
  const overdue = outstanding.filter(isOverdue);

  return (
    <div className="grid grid-cols-3 gap-2 md:gap-4 mb-6">
      <StatCard label="Supplier" value={suppliers.length}
        sub={`${suppliers.filter((s) => s.status === "active").length} ใช้งานอยู่`} />
      <StatCard tone="blue" label="PO รอรับของ" value={open.length} sub={formatBaht(sumTotal(open))} />
      <StatCard
        tone={overdue.length > 0 ? "red" : "emerald"}
        label="ค้างชำระ"
        value={formatBaht(sumTotal(outstanding))}
        sub={overdue.length > 0 ? `${outstanding.length} ใบ · เลยกำหนด ${overdue.length}` : `${outstanding.length} ใบ`}
      />
    </div>
  );
}
