import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";

import Chrome from "@/components/layout/Chrome";
import LanguageProvider from "@/components/layout/LanguageProvider";

// ฟอนต์ของร้าน — Noto Sans Thai (ไทยแบบมีหัว) ตัวเดียวทั้งเว็บ (หัวข้อและเนื้อความ) ดู app/globals.css
// เป็น variable font — โหลดไฟล์เดียวได้ทุกน้ำหนัก ไม่ต้องระบุ weight
const notoSansThai = Noto_Sans_Thai({
  variable: "--font-noto-sans-thai",
  subsets: ["latin", "thai"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PoundBakery",
    template: "%s",
  },
  description: "ร้านเบเกอรี่สดใหม่ อบทุกวัน ด้วยส่วนผสมคุณภาพ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
        />
      </head>
      <body
        className={`${notoSansThai.variable} ${notoSansThai.className} antialiased`}
      >
        <LanguageProvider>
          <Chrome>{children}</Chrome>
        </LanguageProvider>
      </body>
    </html>
  );
}