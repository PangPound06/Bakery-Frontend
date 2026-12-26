/**
 * คิวเว้นระยะก่อนเรียกบริการแผนที่ฟรี — Nominatim และ FOSSGIS OSRM ให้ใช้ไม่เกิน 1 ครั้งต่อวินาที
 *
 * @returns ฟังก์ชันที่ resolve เมื่อถึงคิว (เรียกก่อน fetch ทุกครั้ง)
 */
export function createRequestQueue(intervalMs = 1_100): () => Promise<void> {
  let nextSlot = 0;
  return () => {
    const wait = Math.max(0, nextSlot - Date.now());
    nextSlot = Date.now() + wait + intervalMs;
    return new Promise((resolve) => setTimeout(resolve, wait));
  };
}
