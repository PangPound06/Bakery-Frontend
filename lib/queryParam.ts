/**
 * ค่าจาก query string ของหน้าปัจจุบัน เช่น /menu?cat=cake → readQueryParam("cat") = "cake"
 *
 * ฝั่ง server ได้ "" เสมอ — ถ้าค่าที่อ่านได้มีผลกับสิ่งที่ render ตอน hydrate ให้อ่านผ่าน useSyncExternalStore
 */
export const readQueryParam = (key: string): string =>
  typeof window === "undefined" ? "" : (new URLSearchParams(window.location.search).get(key) ?? "").trim();
