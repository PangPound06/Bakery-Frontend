import { avatarClass, statusBadge } from "./SupplierListTab";
import { formatBaht, formatDate, isOutstanding, PO_STATUS, sumTotal } from "./format";
import { Badge, BTN_DANGER, BTN_NEUTRAL, BTN_PRIMARY, BTN_SUCCESS, BTN_WARN } from "@/components/admin/shared/ui";
import type { PurchaseOrder, Supplier } from "./types";

/** รายละเอียด Supplier — แผงขวาบนจอกว้าง / ในโมดัลบนจอเล็ก */
export default function SupplierDetail({ supplier, pos, onNewPo, onEdit, onToggle, onDelete }: {
  supplier: Supplier;
  /** PO ของเจ้านี้ (ใหม่สุดก่อน) */
  pos: PurchaseOrder[];
  onNewPo: () => void;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const st = statusBadge(supplier);
  const active = supplier.status === "active";
  const outstanding = pos.filter(isOutstanding);
  const info = [
    { label: "ผู้ติดต่อ", value: supplier.contactName },
    { label: "โทรศัพท์", value: supplier.phone },
    { label: "อีเมล", value: supplier.email || "-" },
    { label: "เลขผู้เสียภาษี", value: supplier.taxId || "-" },
    { label: "ที่อยู่", value: supplier.address || "-" },
    { label: "เงื่อนไขชำระ", value: supplier.paymentTerms },
    { label: "ค้างชำระ", value: outstanding.length ? `${formatBaht(sumTotal(outstanding))} (${outstanding.length} ใบ)` : "-" },
  ];

  return (
    <div>
      <div className="text-center mb-4">
        <span className={`size-12 rounded-full grid place-items-center text-base font-medium mx-auto mb-2 ${avatarClass(supplier.id)}`}>
          {supplier.name.slice(0, 2)}
        </span>
        <p className="text-sm font-medium text-amber-800 break-words">{supplier.name}</p>
        <p className="text-xs text-gray-400 mt-0.5">{supplier.category}</p>
        <div className="mt-2"><Badge className={st.className}>{st.label}</Badge></div>
      </div>

      <dl className="space-y-3 border-t border-gray-100 pt-3">
        {info.map((row) => (
          <div key={row.label}>
            <dt className="text-xs text-gray-400">{row.label}</dt>
            <dd className="text-xs font-medium text-amber-800 mt-0.5 break-words">{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className="border-t border-gray-100 mt-3 pt-3">
        <p className="text-xs text-gray-400 mb-2">PO ล่าสุด</p>
        {pos.length === 0 ? (
          <p className="text-xs text-gray-400">ยังไม่มี PO</p>
        ) : (
          <ul className="space-y-2">
            {pos.slice(0, 3).map((po) => (
              <li key={po.id} className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-700">{po.poCode}</p>
                  <p className="text-xs text-gray-400">{formatBaht(po.total)} · {formatDate(po.createdAt)}</p>
                </div>
                <Badge className={PO_STATUS[po.status].badge}>{PO_STATUS[po.status].label}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-gray-100 mt-3 pt-3 flex flex-col gap-2">
        <button onClick={onNewPo} disabled={!active} className={BTN_PRIMARY}>+ สร้าง PO ใหม่</button>
        <button onClick={onEdit} className={BTN_NEUTRAL}>แก้ไขข้อมูล</button>
        <button onClick={onToggle} className={active ? BTN_WARN : BTN_SUCCESS}>{active ? "ระงับ Supplier" : "เปิดใช้งานอีกครั้ง"}</button>
        <button onClick={onDelete} className={BTN_DANGER}>ลบ Supplier ถาวร</button>
      </div>
    </div>
  );
}
