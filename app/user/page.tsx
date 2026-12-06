"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, cx, Dialog } from "@/components/ds";
import NavIcon, { type NavIconName } from "@/components/layout/NavIcon";
import PageHeader from "@/components/layout/PageHeader";
import { displayNameOf, useStoredUser } from "@/lib/useStoredUser";
import { t } from "@/lib/i18n";

const TILES: { href: string; title: string; sub: string; icon: NavIconName; tone: string; iconTone: string }[] = [
  { href: "/user/reservations", title: "การจองคิว", sub: "การจองของฉัน", icon: "calendar", tone: "bg-warn-soft", iconTone: "text-warn-ink" },
  { href: "/user/favorites", title: "รายการโปรด", sub: "เมนูที่บันทึกไว้", icon: "heart", tone: "bg-danger-soft", iconTone: "text-danger" },
  { href: "/location", title: "สาขาของเรา", sub: "ที่อยู่ เวลาเปิด", icon: "pin", tone: "bg-success-soft", iconTone: "text-success" },
  { href: "/user/search-order", title: "ค้นหาคำสั่งซื้อ", sub: "ด้วยเลขออเดอร์", icon: "search", tone: "bg-sand", iconTone: "text-subtle" },
];

const ROWS: { href: string; label: string; icon: NavIconName }[] = [
  { href: "/user/notifications", label: "การแจ้งเตือน", icon: "bell" },
  { href: "/user/profile", label: "ข้อมูลส่วนตัว", icon: "user" },
  { href: "/user/orders", label: "รายการสั่งซื้อ", icon: "orders" },
  { href: "/user/settings", label: "ตั้งค่า", icon: "gear" },
];

/**
 * หน้าบัญชี (แท็บ "บัญชี" ของแถบนำทางแบบแอป) — ทางเข้าหน้าย่อยของผู้ใช้ทั้งหมด
 *
 * ยังไม่ login → ไปหน้า login
 */
export default function AccountPage() {
  const router = useRouter();
  const user = useStoredUser();
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("token")) router.replace("/login");
  }, [router]);

  const name = displayNameOf(user) || t("ผู้ใช้งาน");
  const initial = (displayNameOf(user) || user?.email || "?").charAt(0).toUpperCase();

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("userStatusChanged"));
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      <main className="mx-auto flex max-w-[720px] flex-col gap-5 px-5 pt-8 pb-10 sm:px-6 lg:pt-12">
        <PageHeader title={t("บัญชี")} />

        <section className="flex items-center gap-4 rounded-[24px] border border-line bg-white p-4 sm:p-5" aria-label={t("โปรไฟล์")}>
          <span className="flex size-14 flex-none items-center justify-center overflow-hidden rounded-full bg-ink text-xl font-bold text-cream">
            {user?.profileImage ? <img src={user.profileImage} alt="" className="size-full object-cover" /> : initial}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[17px] font-bold">{name}</span>
            <span className="block truncate text-[13px] text-muted">{user?.email}</span>
          </span>
          <Link
            href="/user/profile"
            className="flex min-h-10 flex-none items-center rounded-full border border-line-strong px-4 text-[13px] font-semibold hover:border-ink"
          >
            {t("แก้ไข")}
          </Link>
        </section>

        <nav aria-label={t("ทางลัดบัญชี")} className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {TILES.map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className={cx(
                "flex min-h-[112px] flex-col justify-between gap-3 rounded-[22px] p-4 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick motion-safe:hover:-translate-y-0.5",
                tile.tone,
              )}
            >
              <span className={cx("flex size-10 items-center justify-center rounded-[14px] bg-white", tile.iconTone)}>
                <NavIcon name={tile.icon} size={20} />
              </span>
              <span>
                <span className="block text-[15px] leading-normal font-bold">{t(tile.title)}</span>
                <span className="block text-xs text-subtle">{t(tile.sub)}</span>
              </span>
            </Link>
          ))}
        </nav>

        <ul className="m-0 flex list-none flex-col p-0">
          {ROWS.map((r) => (
            <li key={r.href} className="border-b border-line">
              <Link href={r.href} className="flex min-h-14 items-center gap-3 px-1 text-[15px] hover:text-brick">
                <NavIcon name={r.icon} size={20} className="text-subtle" />
                <span className="flex-1">{t(r.label)}</span>
                <NavIcon name="chev" size={18} className="text-faint" />
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              className="flex min-h-14 w-full items-center gap-3 px-1 text-left text-[15px] font-semibold text-danger"
            >
              <NavIcon name="logout" size={20} />
              {t("ออกจากระบบ")}
            </button>
          </li>
        </ul>
      </main>

      <Dialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title={t("ออกจากระบบ?")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmLogout(false)}>
              {t("ยกเลิก")}
            </Button>
            <Button variant="dangerSolid" onClick={logout}>
              {t("ออกจากระบบ")}
            </Button>
          </>
        }
      >
        <p className="m-0 text-subtle">{t("ตะกร้าและออเดอร์ของคุณยังอยู่ครบ เข้าสู่ระบบใหม่เมื่อไหร่ก็เห็นเหมือนเดิม")}</p>
      </Dialog>
    </div>
  );
}
