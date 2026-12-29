"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ds";
import { CART_PAGE } from "@/lib/cart";
import { useLoggedIn } from "@/lib/useStoredUser";
import { loginHref } from "@/lib/loginRedirect";
import { useOrderMode } from "@/lib/useOrderMode";
import NavIcon, { type NavIconName } from "./NavIcon";
import { useCartCount } from "./useCartCount";
import { t, tIn } from "@/lib/i18n";

/** หน้าที่ไม่ใช่หน้าเมนู — นอกจากนี้ถือเป็นหน้าหมวด/หน้าสินค้า (แท็บ "เมนู") */
const NON_MENU_PREFIXES = [
  "/cart",
  "/checkout",
  "/dine-in",
  "/user",
  "/login",
  "/register",
  "/forgotpassword",
  "/auth",
  "/reservation",
  "/location",
  "/order-mode",
  "/terms",
  "/privacy",
  "/admin",
];

const startsWith = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

interface Tab {
  key: "home" | "menu" | "cart" | "orders" | "account";
  label: string;
  href: string;
  icon: NavIconName;
  active: boolean;
  badge?: number;
}

/**
 * แถบนำทางแบบแอป (ดีไซน์ iPhone / iPad)
 *
 * - มือถือ และ iPad แนวตั้ง (< lg): แถบล่างลอย 5 แท็บ
 * - iPad แนวนอน / จอ 1024–1279 (lg ถึงก่อน xl): แถบซ้าย
 * - จอเตี้ย (short — มือถือถือแนวนอน / จอพับ): แถบซ้ายแบบแคบ ไม่มีชื่อร้าน
 * - จอคอม (xl ขึ้นไป): ไม่แสดง — ใช้แถบบนของ Header แบบเดิม
 *
 * หน้าต่าง ๆ ต้องเว้นที่ให้แถบนี้: Chrome เว้นซ้ายให้แถบซ้าย, Footer เว้นล่างให้แถบล่าง
 * ระยะที่ต้องเว้นอยู่ในตัวแปร --nav-bottom / --nav-left (app/globals.css)
 */
/**
 * ตำแหน่งของปุ่ม/แถบที่ลอยเหนือแถบล่าง (ปุ่มไปชำระเงิน แถบสรุปตะกร้า ปุ่มรอบทานที่ร้าน)
 * กว้างเท่าแถบล่าง และซ่อนบนจอ lg ขึ้นไปเหมือนกัน — ใช้ค่าเดียวกันทุกหน้า ไม่ให้ทับแถบนำทาง
 */
export const ABOVE_APP_NAV =
  "fixed inset-x-3.5 bottom-(--nav-bottom) z-30 md:inset-x-auto md:left-1/2 md:w-[min(560px,calc(100%-48px))] md:-translate-x-1/2 lg:hidden short:right-3.5 short:left-[calc(var(--nav-left)+14px)] short:mx-auto short:w-auto short:max-w-[560px] short:translate-x-0";

export default function AppNav() {
  const pathname = usePathname() ?? "/";
  const mode = useOrderMode();
  const cartHref = CART_PAGE[mode];
  const loggedIn = useLoggedIn();
  const cart = useCartCount(mode, pathname);

  const onCart = startsWith(pathname, "/cart") || startsWith(pathname, "/checkout") || startsWith(pathname, "/dine-in/round");
  const onOrders = startsWith(pathname, "/user/orders") || startsWith(pathname, "/dine-in/bill");
  const onAccount =
    !onOrders && (startsWith(pathname, "/user") || startsWith(pathname, "/login") || startsWith(pathname, "/register"));
  const onMenu = pathname === "/menu" || (pathname !== "/" && !NON_MENU_PREFIXES.some((p) => startsWith(pathname, p)));

  const tabs: Tab[] = [
    { key: "home", label: tIn("แถบนำทาง", "หน้าแรก"), href: "/", icon: "home", active: pathname === "/" },
    { key: "menu", label: t("เมนู"), href: "/menu", icon: "menu", active: onMenu },
    { key: "cart", label: t("ตะกร้า"), href: cartHref, icon: "cart", active: onCart, badge: cart.items },
    { key: "orders", label: t("ออเดอร์"), href: loggedIn ? "/user/orders" : loginHref("/user/orders"), icon: "orders", active: onOrders },
    { key: "account", label: t("บัญชี"), href: loggedIn ? "/user" : "/login", icon: "account", active: onAccount },
  ];

  return (
    <>
      {/* แถบล่างลอย — มือถือ / iPad แนวตั้ง */}
      <nav
        aria-label={t("เมนูหลัก")}
        className="fixed inset-x-3.5 bottom-[calc(14px+env(safe-area-inset-bottom))] z-40 grid h-[68px] grid-cols-5 items-center rounded-[26px] border border-line bg-white/95 font-body shadow-[0_12px_30px_rgba(31,26,22,0.10)] backdrop-blur-xl md:inset-x-auto md:left-1/2 md:w-[min(560px,calc(100%-48px))] md:-translate-x-1/2 lg:hidden short:hidden"
      >
        {tabs.map((tab) => (
          <TabLink key={tab.key} tab={tab} layout="bar" />
        ))}
      </nav>

      {/* แถบซ้าย — iPad แนวนอน / จอเตี้ย */}
      <nav
        aria-label={t("เมนูหลัก")}
        className="fixed inset-y-0 left-0 z-40 hidden w-24 flex-col items-center gap-2 border-r border-line bg-cream/95 py-6 font-body backdrop-blur-xl lg:max-xl:flex short:flex short:w-(--nav-left) short:gap-0 short:py-2"
      >
        <Link href="/" className="mb-4 text-center font-display text-[15px] leading-tight font-bold text-ink hover:text-brick short:hidden">
          Pound
          <br />
          Bakery
        </Link>
        {tabs.map((tab) => (
          <TabLink key={tab.key} tab={tab} layout="rail" />
        ))}
      </nav>
    </>
  );
}

function TabLink({ tab, layout }: { tab: Tab; layout: "bar" | "rail" }) {
  const badge = tab.badge && tab.badge > 0 ? (tab.badge > 99 ? "99+" : String(tab.badge)) : null;
  return (
    <Link
      href={tab.href}
      aria-current={tab.active ? "page" : undefined}
      aria-label={badge ? t("{label} ({badge} ชิ้น)", { label: tab.label, badge: badge }) : undefined}
      className={cx(
        "flex flex-col items-center gap-[3px] text-[11px] leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick",
        layout === "rail" && "min-h-16 w-full justify-center text-xs short:min-h-11 short:flex-1 short:text-[11px]",
        tab.active ? "font-bold text-ink" : "text-muted hover:text-ink",
      )}
    >
      <span
        className={cx(
          "relative flex h-[30px] items-center justify-center rounded-full",
          layout === "rail" && "h-9 short:h-[30px]",
          tab.active ? "w-11 bg-warn-soft text-warn-ink" : "",
          tab.active && layout === "rail" && "w-[52px] short:w-11",
        )}
      >
        <NavIcon name={tab.icon} />
        {badge && (
          <span className="absolute -top-0.5 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-[5px] text-[10px] font-bold text-cream">
            {badge}
          </span>
        )}
      </span>
      {tab.label}
    </Link>
  );
}
