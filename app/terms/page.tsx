"use client";

import Link from "next/link";
import { t } from "@/lib/i18n";

export default function TermsPage() {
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
            <div className="text-5xl mb-4">📜</div>
            <h1 className="text-3xl font-bold text-body mb-2">
              {t("ข้อกำหนดและเงื่อนไข")}
            </h1>
            <p className="text-muted text-sm">
              Terms and Conditions — Pound Bakery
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
                {t("การยอมรับเงื่อนไข")}
              </h2>
              <p className="text-sm">
                {t("เมื่อท่านสมัครสมาชิกและใช้งานเว็บไซต์ Pound Bakery ถือว่าท่านยอมรับข้อกำหนดและเงื่อนไขทั้งหมดที่ระบุในเอกสารนี้ หากท่านไม่ยอมรับเงื่อนไขเหล่านี้ กรุณาอย่าใช้บริการของเรา")}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  2
                </span>
                {t("การสมัครสมาชิก")}
              </h2>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("ผู้สมัครต้องให้ข้อมูลที่ถูกต้องและเป็นจริง")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("อีเมลที่ใช้สมัครต้องเป็นอีเมลส่วนตัวเท่านั้น อีเมลของพนักงาน (@empbakery.com) ไม่สามารถใช้สมัครสมาชิกได้")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("ท่านมีหน้าที่รักษาความปลอดภัยของบัญชีผู้ใช้ ไม่แชร์รหัสผ่านให้ผู้อื่น")}
                  </span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  3
                </span>
                {t("การสั่งซื้อสินค้า")}
              </h2>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("ราคาสินค้าอาจเปลี่ยนแปลงได้โดยไม่ต้องแจ้งให้ทราบล่วงหน้า")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("การสั่งซื้อจะสมบูรณ์เมื่อได้รับการยืนยันการชำระเงินจากร้านค้า")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("ร้านค้าขอสงวนสิทธิ์ในการยกเลิกคำสั่งซื้อในกรณีที่สินค้าหมด หรือข้อมูลการชำระเงินไม่ถูกต้อง")}
                  </span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  4
                </span>
                {t("การชำระเงิน")}
              </h2>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("รองรับการชำระเงินผ่าน QR PromptPay และบัตรเดบิต/เครดิต")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("การจ่ายด้วย QR พร้อมเพย์ยืนยันอัตโนมัติ ไม่ต้องแนบสลิป ส่วนการโอนพร้อมเพย์เข้าบัญชีร้านต้องแนบสลิปให้ร้านตรวจยอด")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("ห้ามอัพโหลดสลิปปลอม หากตรวจพบจะถูกระงับบัญชีทันที")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  5
                </span>
                {t("การจัดส่ง")}
              </h2>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("ค่าจัดส่งคำนวณตามยอดสั่งซื้อ: ต่ำกว่า ฿100 = ฿50, ฿100-฿500 = ฿20, มากกว่า ฿500 = ฟรี")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("ระยะเวลาจัดส่งอาจแตกต่างกันตามพื้นที่")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("กรุณากรอกที่อยู่ให้ถูกต้องและครบถ้วน")}</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  6
                </span>
                {t("การยกเลิกคำสั่งซื้อ")}
              </h2>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>{t("สามารถยกเลิกคำสั่งซื้อได้ก่อนที่สินค้าจะถูกจัดส่ง")}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("เมื่อยกเลิกคำสั่งซื้อ จำนวนสินค้าจะถูกคืนกลับไปยัง Stock อัตโนมัติ")}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-brick mt-1">•</span>
                  <span>
                    {t("ไม่สามารถยกเลิกคำสั่งซื้อที่มีสถานะ \"จัดส่งแล้ว\" ได้")}
                  </span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  7
                </span>
                {t("การลบบัญชี")}
              </h2>
              <p className="text-sm">
                {t("ท่านสามารถลบบัญชีผู้ใช้ได้ตลอดเวลาผ่านหน้าตั้งค่า เมื่อลบบัญชีแล้ว ข้อมูลส่วนตัวและประวัติการสั่งซื้อจะถูกลบออกจากระบบ การดำเนินการนี้ไม่สามารถย้อนกลับได้")}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-body mb-3 flex items-center gap-2">
                <span className="w-8 h-8 bg-warn-soft rounded-lg flex items-center justify-center text-sm">
                  8
                </span>
                {t("ข้อจำกัดความรับผิดชอบ")}
              </h2>
              <p className="text-sm">
                {t("ร้าน Pound Bakery จะไม่รับผิดชอบต่อความเสียหายใดๆ ที่เกิดจากการใช้งานเว็บไซต์อย่างไม่ถูกต้อง หรือจากเหตุสุดวิสัยที่อยู่นอกเหนือการควบคุมของร้านค้า")}
              </p>
            </section>
          </div>

          {/* Footer */}
          <div className="mt-10 pt-6 border-t border-line text-center">
            <p className="text-muted text-xs">
              {t("© 2569 Pound Bakery — สงวนลิขสิทธิ์")}
            </p>
            <div className="mt-3 flex justify-center gap-4">
              <Link
                href="/privacy"
                className="text-brick hover:text-body text-sm font-medium"
              >
                {t("นโยบายความเป็นส่วนตัว →")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
