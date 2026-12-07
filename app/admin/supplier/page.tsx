"use client";

import { useState } from "react";
import AdminModal from "@/components/admin/shared/AdminModal";
import InvoiceTab from "@/components/admin/supplier/InvoiceTab";
import KpiCards from "@/components/admin/supplier/KpiCards";
import PurchaseOrderFormModal from "@/components/admin/supplier/PurchaseOrderFormModal";
import PurchaseOrderTab from "@/components/admin/supplier/PurchaseOrderTab";
import ReportTab from "@/components/admin/supplier/ReportTab";
import SupplierDetail from "@/components/admin/supplier/SupplierDetail";
import SupplierFormModal from "@/components/admin/supplier/SupplierFormModal";
import SupplierListTab from "@/components/admin/supplier/SupplierListTab";
import SupplierSkeleton from "@/components/admin/supplier/SupplierSkeleton";
import SupplyItemFormModal from "@/components/admin/supplier/SupplyItemFormModal";
import SupplyItemsTab from "@/components/admin/supplier/SupplyItemsTab";
import { isFinal, isOverdue } from "@/components/admin/supplier/format";
import { confirmDeleteSupplier, confirmToggleSupplier } from "@/components/admin/supplier/supplierActions";
import { showError } from "@/components/admin/shared/alerts";
import type { PurchaseOrder, Supplier, SupplierTab, SupplyItem } from "@/components/admin/supplier/types";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/admin/shared/ui";
import { useSupplierData } from "@/components/admin/supplier/useSupplierData";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useRequireAdmin } from "@/lib/useRequireAdmin";

type OpenModal =
  | { kind: "supplier"; supplier?: Supplier }
  | { kind: "po"; supplier: Supplier; po?: PurchaseOrder }
  | { kind: "item"; item?: SupplyItem }
  /** รายละเอียด Supplier บนจอเล็ก (จอกว้างเป็นแผงขวา) */
  | { kind: "detail" };

/** แผงรายละเอียดด้านขวาแสดงตั้งแต่จอ lg */
const SIDE_PANEL_QUERY = "(min-width: 1024px)";

/**
 * Supplier และการจัดซื้อ — BUSINESS_RULES.md ข้อ 12
 * รายชื่อ Supplier · ใบสั่งซื้อ (หลายรายการ) · ใบแจ้งหนี้/ครบกำหนด · รายการวัตถุดิบ · รายงาน + export CSV
 * หน้าหลังร้าน: ชุดสี amber/gray และภาษาไทยเสมอ (ข้อ 7)
 */
export default function SupplierPage() {
  useRequireAdmin();
  const data = useSupplierData();
  const sidePanel = useMediaQuery(SIDE_PANEL_QUERY);
  const [tab, setTab] = useState<SupplierTab>("list");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [modal, setModal] = useState<OpenModal | null>(null);
  const close = () => setModal(null);

  if (data.loading) return <SupplierSkeleton />;

  const { suppliers, pos, items } = data;
  const selected = suppliers.find((s) => s.id === selectedId) ?? (sidePanel ? suppliers[0] : undefined);
  const posOf = (supplierId: number) => pos.filter((p) => p.supplierId === supplierId);
  const openCount = pos.filter((p) => !isFinal(p)).length;
  const overdueCount = pos.filter(isOverdue).length;

  const select = (s: Supplier) => {
    setSelectedId(s.id);
    if (!sidePanel) setModal({ kind: "detail" });
  };

  const toggle = async (s: Supplier) => {
    const updated = await confirmToggleSupplier(s);
    if (updated) data.upsertSupplier(updated);
  };

  const remove = async (s: Supplier) => {
    if (!(await confirmDeleteSupplier(s, posOf(s.id).length))) return;
    data.removeSupplier(s.id);
    setSelectedId(null);
    close();
  };

  const editPo = (po: PurchaseOrder) => {
    const supplier = suppliers.find((s) => s.id === po.supplierId);
    if (supplier) setModal({ kind: "po", supplier, po });
    else showError("ไม่พบ Supplier ของใบสั่งซื้อนี้");
  };

  const tabs: { key: SupplierTab; label: string; badge?: { count: number; className: string } }[] = [
    { key: "list", label: "รายชื่อ Supplier" },
    { key: "po", label: "คำสั่งซื้อ (PO)", badge: { count: openCount, className: "bg-amber-500" } },
    { key: "invoice", label: "ใบแจ้งหนี้", badge: { count: overdueCount, className: "bg-red-500" } },
    { key: "items", label: "รายการวัตถุดิบ" },
    { key: "report", label: "รายงาน / Export" },
  ];

  const detail = selected && (
    <SupplierDetail
      supplier={selected}
      pos={posOf(selected.id)}
      onNewPo={() => setModal({ kind: "po", supplier: selected })}
      onEdit={() => setModal({ kind: "supplier", supplier: selected })}
      onToggle={() => toggle(selected)}
      onDelete={() => remove(selected)}
    />
  );

  return (
    <div className="min-h-screen bg-amber-50 flex">
      <main className="flex-1 min-w-0 p-3 md:p-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-xl md:text-3xl font-bold text-amber-800 flex items-center gap-3">
              <span className="text-2xl md:text-4xl">🏢</span>Manage Supplier
            </h1>
            <p className="text-amber-600 text-sm mt-1">ผู้จัดจำหน่าย ใบสั่งซื้อ และรายงานการซื้อ</p>
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2">
            <button onClick={data.reload} disabled={data.refreshing} className={BTN_SECONDARY}>
              <i className={`fa-solid fa-rotate-right mr-2 ${data.refreshing ? "fa-spin" : ""}`} />
              รีเฟรช
            </button>
            <button onClick={() => setModal({ kind: "supplier" })} className={BTN_PRIMARY}>+ เพิ่ม Supplier</button>
          </div>
        </header>

        {data.error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            โหลดข้อมูลไม่สำเร็จ: {data.error}
          </div>
        )}

        <KpiCards suppliers={suppliers} pos={pos} />

        <div className="bg-white rounded-2xl shadow-sm border border-amber-100 overflow-hidden">
          <nav className="flex border-b border-gray-100 px-2 overflow-x-auto scrollbar-hide" aria-label="ส่วนของหน้า Supplier">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                aria-current={tab === t.key ? "page" : undefined}
                className={`px-4 md:px-5 py-3.5 text-xs md:text-sm font-medium border-b-2 whitespace-nowrap shrink-0 transition-colors outline-none focus-visible:bg-amber-50 ${tab === t.key ? "border-amber-500 text-amber-700" : "border-transparent text-gray-500 hover:text-gray-700"}`}
              >
                {t.label}
                {t.badge && t.badge.count > 0 && (
                  <span className={`ml-1.5 text-white text-[11px] px-1.5 py-0.5 rounded-full ${t.badge.className}`}>{t.badge.count}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="p-3 md:p-5">
            {tab === "list" && (
              <SupplierListTab
                suppliers={suppliers}
                pos={pos}
                selectedId={selected?.id ?? null}
                onSelect={select}
                onNewPo={(s) => setModal({ kind: "po", supplier: s })}
                onToggle={toggle}
              />
            )}
            {tab === "po" && <PurchaseOrderTab pos={pos} onEdit={editPo} onChanged={data.upsertPo} />}
            {tab === "invoice" && <InvoiceTab pos={pos} onChanged={data.upsertPo} />}
            {tab === "items" && (
              <SupplyItemsTab
                items={items}
                pos={pos}
                onAdd={() => setModal({ kind: "item" })}
                onEdit={(item) => setModal({ kind: "item", item })}
                onChanged={data.upsertItem}
              />
            )}
            {tab === "report" && <ReportTab />}
          </div>
        </div>
      </main>

      {sidePanel && detail && (
        <aside className="w-72 shrink-0 bg-white border-l border-amber-100 p-5 overflow-y-auto">
          <p className="text-sm font-medium text-amber-700 mb-4">รายละเอียด Supplier</p>
          {detail}
        </aside>
      )}

      {modal?.kind === "detail" && !sidePanel && detail && (
        <AdminModal title="รายละเอียด Supplier" onClose={close}>{detail}</AdminModal>
      )}
      {modal?.kind === "supplier" && (
        <SupplierFormModal supplier={modal.supplier} onClose={close} onSaved={data.upsertSupplier} />
      )}
      {modal?.kind === "po" && (
        <PurchaseOrderFormModal
          supplier={modal.supplier}
          po={modal.po}
          items={items}
          pos={pos}
          onClose={close}
          onSaved={data.upsertPo}
          onItemCreated={data.upsertItem}
        />
      )}
      {modal?.kind === "item" && <SupplyItemFormModal item={modal.item} onClose={close} onSaved={data.upsertItem} />}
    </div>
  );
}
