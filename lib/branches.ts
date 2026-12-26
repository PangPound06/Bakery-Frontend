"use client";

import { useEffect, useState } from "react";

/** สาขาที่เปิดอยู่ (GET /api/store/branches) — ใช้เลือกสาขาตอนทานที่ร้านและจองโต๊ะ */
export interface StoreBranch {
  id: number;
  name: string;
  address?: string | null;
  hours?: string | null;
}

/** null = กำลังโหลด · [] = ไม่มีสาขาเปิด หรือโหลดไม่ได้ */
export function useActiveBranches(): StoreBranch[] | null {
  const [branches, setBranches] = useState<StoreBranch[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/store/branches`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((data: { branches?: StoreBranch[] }) => {
        if (!cancelled) setBranches(data.branches ?? []);
      })
      .catch(() => {
        if (!cancelled) setBranches([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return branches;
}
