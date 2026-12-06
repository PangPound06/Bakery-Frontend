/**
 * จำลำดับหน้าที่เปิดภายในเว็บ (เฉพาะแท็บนี้ ตั้งแต่โหลดหน้าเว็บครั้งแรก)
 * เพื่อให้ปุ่มย้อนกลับรู้ว่า "ย้อนไปหน้าที่มา" ได้ไหม — ถ้าผู้ใช้เข้าหน้านี้ตรงๆ (ลิงก์ภายนอก/รีเฟรช)
 * การ router.back() จะพาออกนอกเว็บ จึงต้องไปหน้าสำรองแทน
 */
const visited: string[] = [];

/** เรียกทุกครั้งที่ path เปลี่ยน — ถ้า path ใหม่คือหน้าก่อนหน้า ถือว่าเป็นการย้อนกลับ (pop) */
export function recordPageView(path: string) {
  if (visited.at(-1) === path) return;
  if (visited.at(-2) === path) visited.pop();
  else visited.push(path);
}

export const canGoBackInApp = () => visited.length > 1;
