"use client";

import { useCallback } from "react";

/**
 * ใส่ชื่อคอลัมน์ (data-label) ให้ทุกช่องของตาราง class "stack-table" ในกล่องที่ผูก ref นี้
 * เพื่อให้ iPad แนวตั้งแสดงเป็นการ์ด "ชื่อคอลัมน์ · ค่า" (CSS อยู่ใน app/globals.css)
 *
 * ใช้: const stackRef = useStackTable(); <div ref={stackRef}><table className="stack-table">…</table></div>
 * เป็น callback ref — กล่องที่โผล่มาทีหลัง (หลังโหลดข้อมูล) ก็ทำงาน · แถวที่เพิ่ม/เปลี่ยนภายหลังได้ชื่อคอลัมน์อัตโนมัติ
 */
export function useStackTable() {
  return useCallback((root: HTMLElement | null) => {
    if (!root) return;
    const label = () => {
      root.querySelectorAll<HTMLTableElement>("table.stack-table").forEach((table) => {
        const heads = Array.from(table.querySelectorAll("thead th"), (th) => th.textContent?.trim() ?? "");
        table.querySelectorAll("tbody tr").forEach((row) => {
          let column = 0;
          for (const cell of Array.from(row.children) as HTMLTableCellElement[]) {
            const name = cell.colSpan > 1 ? "" : (heads[column] ?? "");
            if (cell.dataset.label !== name) cell.dataset.label = name;
            column += cell.colSpan || 1;
          }
        });
      });
    };
    label();
    const observer = new MutationObserver(label);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);
}
