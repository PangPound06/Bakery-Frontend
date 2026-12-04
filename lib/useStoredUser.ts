"use client";

import { useMemo, useSyncExternalStore } from "react";

/** ข้อมูลผู้ใช้ที่หน้า login เก็บไว้ใน localStorage("user") */
export interface StoredUser {
  email?: string;
  fullname?: string;
  fullName?: string;
  profileImage?: string;
}

/** login / logout / แก้โปรไฟล์ ยิง "userStatusChanged" · แท็บอื่นเปลี่ยนค่า = "storage" */
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener("userStatusChanged", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("userStatusChanged", onChange);
  };
};

/** login อยู่ไหม (มี token) — ฝั่ง server ถือว่ายังไม่ login */
export const useLoggedIn = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => !!localStorage.getItem("token"),
    () => false,
  );

/** ผู้ใช้ที่ login อยู่ (null = ยังไม่ login หรือข้อมูลเสีย) — อัปเดตเองเมื่อ login/logout */
export function useStoredUser(): StoredUser | null {
  // อ่านเป็นสตริงก่อน (ค่าเดิมระหว่าง render) แล้วค่อย parse — useSyncExternalStore ต้องได้ค่าที่เทียบกันได้
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem("user") ?? "",
    () => "",
  );
  return useMemo(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredUser;
    } catch {
      return null;
    }
  }, [raw]);
}

/** ชื่อที่แสดง (backend บางจุดส่ง fullname บางจุด fullName) */
export const displayNameOf = (user: StoredUser | null): string => (user?.fullname || user?.fullName || "").trim();
