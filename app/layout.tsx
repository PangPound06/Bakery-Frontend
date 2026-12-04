import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import "./globals.css";

import Chrome from "@/components/layout/Chrome";
import LanguageProvider from "@/components/layout/LanguageProvider";

// ฟอนต์ของร้าน — IBM Plex Sans Thai ตัวเดียวทั้งเว็บ (หัวข้อและเนื้อความ) ดู app/globals.css
// ฟอนต์นี้ไม่มีแบบ variable จึงต้องระบุน้ำหนักที่ใช้จริง: 400 ปกติ · 500 · 600 semibold · 700 bold
const plexSansThai = IBM_Plex_Sans_Thai({
  variable: "--font-plex-sans-thai",
  weight: ["400", "500", "600", "700"],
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
        className={`${plexSansThai.variable} ${plexSansThai.className} antialiased`}
      >
        <LanguageProvider>
          <Chrome>{children}</Chrome>
        </LanguageProvider>
      </body>
    </html>
  );
}