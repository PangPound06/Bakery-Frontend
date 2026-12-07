"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DineInBar from "@/components/layout/DineInBar";
import StoreClosedBanner from "@/components/ui/StoreClosedBanner";
import { recordPageView } from "@/lib/navHistory";

// หน้าที่ไม่ต้องแสดง Header / Footer / DineInBar
const HIDE_CHROME_ON = ["/order-mode", "/rider"]; // /rider = หน้าไรเดอร์บนมือถือ ใช้จอเต็ม

export default function Chrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // จำลำดับหน้าให้ปุ่มย้อนกลับ (BackLink) ย้อนไปหน้าที่มาได้จริง
  useEffect(() => recordPageView(pathname), [pathname]);
  const hideChrome = HIDE_CHROME_ON.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );

  if (hideChrome) {
    return <>{children}</>;
  }

  // lg ถึงก่อน xl (iPad แนวนอน) มีแถบนำทางด้านซ้ายกว้าง 96px (AppNav) — เลื่อนทั้งหน้าไปทางขวาเท่านั้น
  return (
    <div className="lg:max-xl:pl-24">
      <Header />
      <StoreClosedBanner />
      <DineInBar />
      {children}
      <Footer />
    </div>
  );
}