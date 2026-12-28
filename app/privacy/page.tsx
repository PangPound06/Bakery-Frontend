"use client";

import Link from "next/link";
import { t } from "@/lib/i18n";

export default function PrivacyPage() {
  return (
    <div
      className="min-h-screen bg-cream    py-12 px-4"
    >
      <div className="max-w-3xl mx-auto">
        {/* Back */}
        <Link
          href="/register"
          className="inline-flex items-center gap-2 text-brick hover:text-body mb-8 transition-colors"
        >
          {t("← กลับหน้าสมัครสมาชิก")}
        </Link>

        <div className="bg-white rounded-2xl shadow-xl p-8 sm:p-10">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="text-5xl mb-4">🔒</div>
            <h1 className="text-3xl font-bold text-body mb-2">
              {t("นโยบายความเป็นส่วนตัว")}
            </h1>
            <p className="text-muted text-sm">
              Privacy Policy — Pound Bakery
            </p>
            <p className="text-muted text-xs mt-1">
              {t("อัพเดทล่าสุด: 28 ธันวาคม 2569")}
            </p>
          </div>

          {/* Content */}
          <div className="space-y-8 text-body leading-relaxed">
            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  1
                </span>
                {t("ข้อมูลที่เราเก็บรวบรวม")}
              </h2>
              <p className="text-sm mb-3">
                {t("เราเก็บรวบรวมข้อมูลส่วนบุคคลเท่าที่จำเป็นต่อการให้บริการ ได้แก่:")}
              </p>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("ชื่อ-นามสกุล และอีเมล (ใช้สำหรับการสมัครสมาชิกและติดต่อ)")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("เบอร์โทรศัพท์ (ใช้สำหรับติดต่อเรื่องการจัดส่ง)")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("ที่อยู่จัดส่ง (ใช้สำหรับจัดส่งสินค้า)")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("รูปโปรไฟล์ (เฉพาะเมื่อท่านเลือกอัพโหลด)")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("ข้อมูลการสั่งซื้อและการชำระเงิน")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  2
                </span>
                {t("วัตถุประสงค์ในการใช้ข้อมูล")}
              </h2>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("เพื่อให้บริการและดำเนินการสั่งซื้อ")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("เพื่อติดต่อสื่อสารเกี่ยวกับคำสั่งซื้อ")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("เพื่อปรับปรุงและพัฒนาบริการของเรา")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("เพื่อส่งข่าวสารและโปรโมชัน (เฉพาะเมื่อท่านยินยอม)")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  3
                </span>
                {t("การเข้าสู่ระบบด้วย Google")}
              </h2>
              <p className="text-sm">
                {t("หากท่านเลือกเข้าสู่ระบบผ่าน Google OAuth เราจะได้รับข้อมูลจาก Google ได้แก่ ชื่อ อีเมล และรูปโปรไฟล์ เราจะใช้ข้อมูลเหล่านี้เพื่อสร้างบัญชีผู้ใช้และอำนวยความสะดวกในการเข้าสู่ระบบเท่านั้น เราจะไม่เข้าถึงข้อมูลอื่นๆ ในบัญชี Google ของท่าน")}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  4
                </span>
                {t("การรักษาความปลอดภัย")}
              </h2>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("รหัสผ่านถูกเก็บเป็นค่าแฮชแบบทางเดียวด้วย Argon2id (บัญชีเดิมจะเปลี่ยนให้เมื่อเข้าสู่ระบบ) เราไม่สามารถอ่านรหัสผ่านของท่านได้")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("ใช้ระบบ JWT Token สำหรับยืนยันตัวตน")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("ข้อมูลการชำระเงินผ่านบัตรจะไม่ถูกจัดเก็บในระบบของเรา")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("รูปภาพถูกจัดเก็บอย่างปลอดภัยบน Cloudinary")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  5
                </span>
                {t("การเปิดเผยข้อมูล")}
              </h2>
              <p className="text-sm">
                {t("เราจะไม่ขาย แลกเปลี่ยน หรือเปิดเผยข้อมูลส่วนบุคคลของท่านให้แก่บุคคลที่สาม ยกเว้นในกรณีต่อไปนี้:")}
              </p>
              <ul className="text-sm space-y-2 mt-3">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("เมื่อได้รับความยินยอมจากท่าน")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("เมื่อกฎหมายกำหนด")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("เพื่อดำเนินการจัดส่งสินค้า (เฉพาะข้อมูลที่จำเป็น)")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("เพื่อแปลงหมุดจัดส่งเป็นที่อยู่และแสดงเส้นทางจัดส่ง เราส่งเฉพาะพิกัดให้ผู้ให้บริการแผนที่ (OpenStreetMap / FOSSGIS) โดยไม่มีชื่อ เบอร์โทร หรืออีเมลของท่าน")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  6
                </span>
                Cookies
              </h2>
              <p className="text-sm">
                {t("เว็บไซต์ใช้ localStorage สำหรับจัดเก็บข้อมูลการเข้าสู่ระบบ (Token) และข้อมูลผู้ใช้เพื่ออำนวยความสะดวกในการใช้งาน ท่านสามารถล้างข้อมูลเหล่านี้ได้โดยการออกจากระบบหรือล้างข้อมูลเว็บไซต์ในเบราว์เซอร์")}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  7
                </span>
                {t("สิทธิ์ของท่าน")}
              </h2>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("แก้ไขข้อมูลส่วนตัวได้ตลอดเวลาผ่านหน้าโปรไฟล์")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("ลบรูปโปรไฟล์ได้ตลอดเวลา")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("ลบบัญชีผู้ใช้ได้ผ่านหน้าตั้งค่า (ข้อมูลทั้งหมดจะถูกลบ)")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("ขอข้อมูลส่วนบุคคลที่เราจัดเก็บเกี่ยวกับท่าน")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  8
                </span>
                {t("ติดต่อเรา")}
              </h2>
              <p className="text-sm mb-3">
                {t("หากมีคำถามเกี่ยวกับนโยบายความเป็นส่วนตัว สามารถติดต่อได้ที่:")}
              </p>
              <div className="bg-warn-bg rounded-xl p-4 text-sm space-y-2">
                <p className="flex items-center gap-2">
                  <span>📧</span>
                  <span>Email: support@mybakery.com</span>
                </p>
                <p className="flex items-center gap-2">
                  <span>📞</span>
                  <span>{t("โทร: 093-125-3748")}</span>
                </p>
                <p className="flex items-center gap-2">
                  <span>🏪</span>
                  <span>{t("Pound Bakery — ร้านเบเกอรี่สดใหม่ อบทุกวัน")}</span>
                </p>
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="mt-10 pt-6 border-t border-line text-center">
            <p className="text-muted text-xs">
              {t("© 2569 Pound Bakery — สงวนลิขสิทธิ์")}
            </p>
            <div className="mt-3 flex justify-center gap-4">
              <Link
                href="/terms"
                className="text-brick hover:text-body text-sm font-medium"
              >
                {t("← ข้อกำหนดและเงื่อนไข")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
