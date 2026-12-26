import type { LatLng } from "@/lib/delivery";

/**
 * พิกัด → ที่อยู่ภาษาไทย จาก Nominatim ของ OpenStreetMap (ฟรี ไม่ต้องมี key)
 *
 * เรียกจากเบราว์เซอร์ลูกค้าโดยตรง — เรียกผ่าน backend ไม่ได้ Nominatim ปฏิเสธคำขอจาก Render
 *
 * เงื่อนไข https://operations.osmfoundation.org/policies/nominatim/
 * - ไม่เกิน 1 ครั้งต่อวินาที และไม่ถามพิกัดเดิมซ้ำ (เรียกเฉพาะตอนลูกค้าปักหมุด ห้ามใช้ทำช่องค้นหาแบบเดาคำ)
 * - เปลี่ยนผู้ให้บริการหรือปิดได้ที่ env NEXT_PUBLIC_GEOCODE_URL ใน Vercel ("off" = ปิด)
 * ส่งแค่พิกัดที่ปัดแล้ว (~11 เมตร) ไม่มีชื่อ เบอร์ หรืออีเมล
 */
const ENDPOINT = process.env.NEXT_PUBLIC_GEOCODE_URL || "https://nominatim.openstreetmap.org/reverse";
const INTERVAL_MS = 1_100;
const TIMEOUT_MS = 8_000;

interface NominatimResult {
  /** ชื่อร้าน/สถานที่/ถนนที่ใกล้หมุดที่สุด */
  name?: string;
  /** "ถนนฉลองกรุง, แขวงลำปลาทิว, เขตลาดกระบัง, กรุงเทพมหานคร, 10520, ประเทศไทย" */
  display_name?: string;
  address?: { road?: string; country?: string; country_code?: string };
}

const known = new Map<string, string>();
let nextSlot = 0;

const waitForTurn = () => {
  const wait = Math.max(0, nextSlot - Date.now());
  nextSlot = Date.now() + wait + INTERVAL_MS;
  return new Promise((resolve) => setTimeout(resolve, wait));
};

/** "ถนนฉลองกรุง แขวงลำปลาทิว เขตลาดกระบัง กรุงเทพมหานคร 10520" */
const toAddress = ({ name, display_name, address }: NominatimResult): string | null => {
  if (!display_name || address?.country_code !== "th") return null;
  // ชื่อร้าน/สถานที่ที่ใกล้หมุดอาจไม่ใช่ที่ที่ลูกค้าอยู่ — ตัดออก เก็บเฉพาะถนนและเขตการปกครอง
  const place = name && name !== address.road ? name : null;
  const parts = display_name.split(/,\s*/).filter((p) => p !== address.country && p !== place);
  return parts.join(" ") || null;
};

/** null = หาไม่ได้ (ปิดอยู่ / บริการล่ม / ไม่มีข้อมูลตรงนั้น) — ลูกค้าพิมพ์เองได้เสมอ */
export async function addressAt({ lat, lng }: LatLng): Promise<string | null> {
  if (ENDPOINT === "off") return null;
  const query = `lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}`;
  const cached = known.get(query);
  if (cached) return cached;
  try {
    await waitForTurn();
    const res = await fetch(`${ENDPOINT}?format=jsonv2&zoom=18&addressdetails=1&accept-language=th&${query}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const address = res.ok ? toAddress(await res.json()) : null;
    if (address) known.set(query, address);
    return address;
  } catch {
    return null;
  }
}
