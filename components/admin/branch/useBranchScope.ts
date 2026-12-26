"use client";

import { useEffect, useState } from "react";
import { authHeaders } from "@/lib/auth";

export interface BranchOption {
  id: number;
  name: string;
  active: boolean;
}

/** "all" = ทุกสาขา · "none" = ไม่ระบุสาขา · ตัวเลข = id สาขา (ตรงกับ backend OrderBranchFilter.parse) */
export type BranchValue = "all" | "none" | `${number}`;

export interface BranchScope {
  /** มีค่า = พนักงานประจำสาขานี้ เห็นเฉพาะของสาขาตัวเอง (backend บังคับอยู่แล้ว) */
  restrictedBranchId: number | null;
  branches: BranchOption[];
}

/** สาขาที่คนที่ login อยู่ดูคำสั่งซื้อได้ — null = ยังโหลดไม่เสร็จหรือโหลดไม่ได้ (ไม่ต้องแสดงตัวกรอง) */
export function useBranchScope(): BranchScope | null {
  const [scope, setScope] = useState<BranchScope | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/orders/admin/branch-scope`, { headers: authHeaders() })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BranchScope | null) => {
        if (!cancelled && data) setScope(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return scope;
}

/** ชื่อสาขาของคำสั่งซื้อ — บิลทานที่ร้านและออเดอร์เก่าไม่มีสาขา */
export const branchNameOf = (order: { branchName?: string | null }) => order.branchName ?? "ไม่ระบุสาขา";
