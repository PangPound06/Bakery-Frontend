import type { ReactNode } from "react";

/** ชิ้นส่วน UI เล็กๆ ที่ใช้ซ้ำในหน้าหลังร้าน (ชุดสี admin: amber/gray) */

export const INPUT =
  "w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-400";
export const LABEL = "block text-sm font-medium text-gray-700 mb-1";

/** ปุ่มหลัก (ทึบ) / ปุ่มรอง (เส้นขอบ) / ปุ่มอันตราย — BUSINESS_RULES ข้อ 7 ปุ่มคู่ต้องต่างกันชัด */
export const BTN_PRIMARY =
  "px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50";
export const BTN_SECONDARY =
  "px-4 py-2.5 border border-amber-300 text-amber-800 bg-white hover:bg-amber-50 rounded-xl text-sm font-medium transition-colors disabled:opacity-50";
/** ปุ่มรองแบบกลาง (เทา) — การกระทำปกติที่ไม่ใช่ปุ่มหลัก เช่น แก้ไขข้อมูล */
export const BTN_NEUTRAL =
  "px-4 py-2.5 border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 rounded-xl text-sm font-medium transition-colors disabled:opacity-50";
/** ปุ่มเตือน (ส้มอ่อน) — ย้อนกลับได้แต่มีผล เช่น ระงับ */
export const BTN_WARN =
  "px-4 py-2.5 border border-orange-300 text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-xl text-sm font-medium transition-colors disabled:opacity-50";
/** ปุ่มเปิดใช้งาน (เขียว) */
export const BTN_SUCCESS =
  "px-4 py-2.5 border border-green-300 text-green-700 bg-white hover:bg-green-50 rounded-xl text-sm font-medium transition-colors disabled:opacity-50";
export const BTN_DANGER =
  "px-4 py-2.5 border border-red-300 text-red-600 bg-white hover:bg-red-50 rounded-xl text-sm font-medium transition-colors disabled:opacity-50";

/** ปุ่มเล็กในตาราง */
export const BTN_SM = "px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap";

export const TH = "text-left px-4 py-3 font-medium whitespace-nowrap";
export const TD = "px-4 py-3";

export function Badge({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${className}`}>{children}</span>;
}

export function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="text-center py-12 text-gray-400">
      <p className="text-4xl mb-2">{icon}</p>
      <p className="text-sm">{text}</p>
    </div>
  );
}

/** การ์ดตัวเลขสรุป */
export function StatCard({ label, value, sub, tone = "amber" }: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "amber" | "emerald" | "blue" | "red";
}) {
  const tones = {
    amber: "bg-amber-50 border-amber-100 text-amber-800",
    emerald: "bg-emerald-50 border-emerald-100 text-emerald-800",
    blue: "bg-blue-50 border-blue-100 text-blue-800",
    red: "bg-red-50 border-red-100 text-red-700",
  };
  return (
    <div className={`rounded-xl p-2.5 sm:p-3 md:p-4 border min-w-0 ${tones[tone]}`}>
      <p className="text-[11px] md:text-xs opacity-80 mb-1 leading-tight line-clamp-2">{label}</p>
      {/* จอแคบตัวเลขยาว (฿12,345.00) ตัดบรรทัดได้ ไม่ถูกตัดเป็น … */}
      <p className="text-[13px] sm:text-base md:text-2xl font-bold leading-tight tabular-nums break-all">{value}</p>
      {sub && <p className="text-[11px] md:text-xs mt-1 leading-tight line-clamp-2 opacity-80">{sub}</p>}
    </div>
  );
}

/** แท่งแนวนอน (รายงาน) — ชื่อ | แท่ง | ค่า */
export function BarRow({ label, value, ratio, display }: { label: string; value: number; ratio: number; display: string }) {
  return (
    <div className="grid grid-cols-[6rem_1fr_auto] md:grid-cols-[9rem_1fr_auto] items-center gap-3" title={`${label}: ${value}`}>
      <p className="text-xs text-amber-900 truncate">{label}</p>
      <div className="bg-gray-200 rounded-full h-2">
        <div className="bg-amber-500 h-2 rounded-full" style={{ width: `${Math.max(ratio, 0) * 100}%` }} />
      </div>
      <span className="text-xs font-medium text-gray-700 text-right tabular-nums">{display}</span>
    </div>
  );
}
