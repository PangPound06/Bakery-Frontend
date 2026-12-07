"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchPurchaseOrders, fetchSuppliers, fetchSupplyItems } from "./supplierApi";
import type { PurchaseOrder, Supplier, SupplyItem } from "./types";

interface Data {
  suppliers: Supplier[];
  pos: PurchaseOrder[];
  items: SupplyItem[];
}

/** แทนแถวที่ id ตรงกัน หรือเพิ่มไว้หน้าสุดถ้ายังไม่มี */
const upsert = <T extends { id: number }>(list: T[], row: T) =>
  list.some((x) => x.id === row.id) ? list.map((x) => (x.id === row.id ? row : x)) : [row, ...list];

/**
 * ข้อมูลทั้งหน้า Supplier: Supplier · PO · รายการวัตถุดิบ
 * โหลดครั้งแรก/กดรีเฟรชดึงใหม่ทั้งหมด — หลังแก้ทีละรายการใช้ upsert แทน (ไม่ต้องโหลดใหม่ทั้งหน้า)
 */
export function useSupplierData() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchSuppliers(), fetchPurchaseOrders(), fetchSupplyItems()]).then(([s, p, i]) => {
      if (cancelled) return;
      setRefreshing(false);
      if (!s.ok || !p.ok || !i.ok) {
        setError([s, p, i].map((r) => (r.ok ? null : r.message)).find(Boolean) ?? null);
        return;
      }
      setError(null);
      setData({ suppliers: s.data, pos: p.data, items: i.data });
    });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => {
    setRefreshing(true);
    setReloadKey((k) => k + 1);
  }, []);

  const update = useCallback((fn: (d: Data) => Data) => setData((d) => (d ? fn(d) : d)), []);

  return {
    suppliers: data?.suppliers ?? [],
    pos: data?.pos ?? [],
    items: data?.items ?? [],
    loading: data === null && error === null,
    error,
    refreshing,
    reload,
    upsertSupplier: (s: Supplier) => update((d) => ({ ...d, suppliers: upsert(d.suppliers, s) })),
    /** ลบ Supplier — PO ของเจ้านี้ถูกลบที่ backend ด้วย */
    removeSupplier: (id: number) =>
      update((d) => ({ ...d, suppliers: d.suppliers.filter((s) => s.id !== id), pos: d.pos.filter((p) => p.supplierId !== id) })),
    upsertPo: (po: PurchaseOrder) => update((d) => ({ ...d, pos: upsert(d.pos, po) })),
    upsertItem: (item: SupplyItem) =>
      update((d) => ({ ...d, items: upsert(d.items, item).sort((a, b) => a.name.localeCompare(b.name, "th")) })),
  };
}

export type SupplierData = ReturnType<typeof useSupplierData>;
