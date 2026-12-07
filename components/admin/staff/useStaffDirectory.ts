"use client";

import { useCallback, useEffect, useState } from "react";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { fetchBranches, fetchStaffCounts, fetchStaffPage } from "./staffApi";
import { PAGE_SIZE, type Branch, type BranchKey, type StaffCounts, type StaffPage } from "./types";

interface Filters {
  page: number;
  role: string;
  branch: BranchKey;
}

/**
 * รายชื่อพนักงาน: แบ่งหน้า + กรองตำแหน่ง/สาขา/คำค้นที่ server
 * เปลี่ยนตัวกรองแล้วกลับหน้าแรกเสมอ · reload() หลังเพิ่ม/แก้/ลบ
 */
export function useStaffDirectory() {
  const [filters, setFilters] = useState<Filters>({ page: 0, role: "all", branch: "all" });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 350);
  const [list, setList] = useState<StaffPage | null>(null);
  const [counts, setCounts] = useState<StaffCounts | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchBranches().then((r) => !cancelled && r.ok && setBranches(r.data));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;
    fetchStaffCounts(filters.branch).then((r) => !cancelled && r.ok && setCounts(r.data));
    return () => {
      cancelled = true;
    };
  }, [filters.branch, reloadKey]);

  useEffect(() => {
    let cancelled = false;
    fetchStaffPage({ ...filters, size: PAGE_SIZE, search: debouncedSearch }).then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setList(r.data);
        setError(null);
      } else {
        setError(r.message);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [filters, debouncedSearch, reloadKey]);

  return {
    list,
    counts,
    branches,
    error,
    loading: list === null && error === null,
    filters,
    search,
    setSearch: (text: string) => {
      setSearch(text);
      setFilters((f) => ({ ...f, page: 0 }));
    },
    setPage: (page: number) => setFilters((f) => ({ ...f, page })),
    setRole: (role: string) => setFilters((f) => ({ ...f, role, page: 0 })),
    /** เปลี่ยนสาขา → ล้างตัวกรองตำแหน่งด้วย (ตำแหน่งที่เลือกอาจไม่มีในสาขานั้น) */
    setBranch: (branch: BranchKey) => setFilters({ page: 0, role: "all", branch }),
    reload: useCallback(() => setReloadKey((k) => k + 1), []),
  };
}

export type StaffDirectory = ReturnType<typeof useStaffDirectory>;
