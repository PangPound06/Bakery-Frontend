"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { canGoBackInApp } from "@/lib/navHistory";

type Props = Omit<ComponentProps<typeof Link>, "href" | "onClick"> & {
  /** หน้าที่จะไปเมื่อไม่มีหน้าก่อนหน้าในเว็บ (เช่น เปิดลิงก์ตรงหรือรีเฟรช) */
  fallbackHref: string;
};

/** ปุ่มย้อนกลับไปหน้าที่มา — ถ้าไม่มีหน้าก่อนหน้าในเว็บจะไป fallbackHref */
export default function BackLink({ fallbackHref, ...rest }: Props) {
  const router = useRouter();
  return (
    <Link
      {...rest}
      href={fallbackHref}
      onClick={(e) => {
        if (!canGoBackInApp()) return;
        e.preventDefault();
        router.back();
      }}
    />
  );
}
