/**
 * พากลับไปหน้าที่ค้างไว้หลังเข้าสู่ระบบ — เช่น กดเพิ่มลงตะกร้าตอนยังไม่ล็อกอิน แล้วกลับมาหน้าสินค้าเดิม
 *
 * รับเฉพาะ path ภายในเว็บเรา (ขึ้นต้น "/" ตัวเดียว) กันลิงก์ ?next= พาไปเว็บอื่น
 * ไม่พากลับไปหน้าเข้าสู่ระบบ/สมัคร และไม่พาลูกค้าเข้าหลังร้าน
 */
const BLOCKED_PREFIXES = ["/login", "/register", "/auth", "/admin"];
/** ล็อกอินด้วย Google ออกไปเว็บอื่นแล้วกลับมาที่ /auth/google/callback — จำหน้าที่ค้างไว้ใน sessionStorage */
const GOOGLE_NEXT_KEY = "loginNext";

export function safeNext(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  if (BLOCKED_PREFIXES.some((p) => raw === p || raw.startsWith(p + "/") || raw.startsWith(p + "?"))) return null;
  return raw;
}

/** ลิงก์หน้าเข้าสู่ระบบ ที่เข้าสำเร็จแล้วพากลับมา next */
export function loginHref(next?: string | null): string {
  const target = safeNext(next);
  return target ? `/login?next=${encodeURIComponent(target)}` : "/login";
}

/** ก่อนออกไปล็อกอินกับ Google */
export function rememberNextForGoogle(next: string | null) {
  const target = safeNext(next);
  if (target) sessionStorage.setItem(GOOGLE_NEXT_KEY, target);
  else sessionStorage.removeItem(GOOGLE_NEXT_KEY);
}

/** หน้า callback ของ Google — อ่านครั้งเดียวแล้วลบ */
export function takeNextFromGoogle(): string | null {
  const target = safeNext(sessionStorage.getItem(GOOGLE_NEXT_KEY));
  sessionStorage.removeItem(GOOGLE_NEXT_KEY);
  return target;
}

/** หน้าเลือกแบบการสั่งหลังเข้าสู่ระบบ — ติด ?from=login ไว้ให้หน้านั้นรู้ว่าไม่มีหน้าก่อนหน้าให้ย้อนกลับ */
export const afterLoginHref = (href: string): string => (href === "/order-mode" ? "/order-mode?from=login" : href);
