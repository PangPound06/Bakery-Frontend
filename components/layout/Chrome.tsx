"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DineInBar from "@/components/layout/DineInBar";
import StoreClosedBanner from "@/components/ui/StoreClosedBanner";
import { recordPageView } from "@/lib/navHistory";

// หน้าที่ไม่ต้องแสดง Header / Footer / DineInBar
const HIDE_CHROME_ON = ["/order-mode"];
// หน้าที่ลูกค้ากำลังทำงานให้จบ (จ่ายเงิน / ติดตามของ) — ไม่แสดง Footer ที่พาออกไปหน้าอื่น
const HIDE_FOOTER_ON = ["/checkout", "/user/orders/track"];
const matches = (pathname: string, prefixes: string[]) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(p + "/"));

export default function Chrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // จำลำดับหน้าให้ปุ่มย้อนกลับ (BackLink) ย้อนไปหน้าที่มาได้จริง
  useEffect(() => recordPageView(pathname), [pathname]);
  const hideChrome = matches(pathname, HIDE_CHROME_ON);
  const hideFooter = matches(pathname, HIDE_FOOTER_ON);

  if (hideChrome) {
    return <>{children}</>;
  }

  // lg ถึงก่อน xl (iPad แนวนอน) มีแถบนำทางด้านซ้ายกว้าง 96px (AppNav) — เลื่อนทั้งหน้าไปทางขวาเท่านั้น
  // จอเตี้ย (short) แถบซ้ายแคบกว่า กว้างเท่า --nav-left
  // หลังร้านมีแถบเมนูของตัวเอง (AdminSidebar) ไม่ต้องเว้น
  const isAdmin = matches(pathname, ["/admin"]);
  return (
    <div className={isAdmin ? undefined : "lg:max-xl:pl-24 short:pl-(--nav-left)"}>
      <Header />
      <StoreClosedBanner />
      <DineInBar />
      {children}
      {!hideFooter && <Footer />}
    </div>
  );
}
