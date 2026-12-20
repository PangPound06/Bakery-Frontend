import type { Metadata } from "next";
import { Google_Sans } from "next/font/google";
import "./globals.css";

import Chrome from "@/components/layout/Chrome";
import LanguageProvider from "@/components/layout/LanguageProvider";

// ฟอนต์ของร้าน — Google Sans (ตัวละติน) + Google Sans Thai (ตัวไทย) ตัวเดียวทั้งเว็บ ดู app/globals.css
// บน Google Fonts ตัวไทยรวมอยู่ในตระกูล Google Sans แล้ว (subset "thai") — โหลดชุดเดียวได้ทั้งสองภาษา
// เป็น variable font น้ำหนัก 400–700 — โหลดไฟล์เดียวได้ทุกน้ำหนัก ไม่ต้องระบุ weight
const googleSans = Google_Sans({
  variable: "--font-google-sans",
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
        className={`${googleSans.variable} ${googleSans.className} antialiased`}
      >
        <LanguageProvider>
          <Chrome>{children}</Chrome>
        </LanguageProvider>
      </body>
    </html>
  );
}