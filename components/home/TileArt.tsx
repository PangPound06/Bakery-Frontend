/**
 * ภาพประกอบของการ์ดทางลัดหน้าแรก — วาดด้วย SVG ใช้สีจาก token ของดีไซน์เท่านั้น (var(--color-*))
 *
 * ทุกภาพ viewBox 240×140 วางในช่องของตัวเอง ไม่ซ้อนใต้ข้อความ (BUSINESS_RULES.md ข้อ 7)
 */

const c = (name: string) => `var(--color-${name})`;

interface ArtProps {
  className?: string;
}

/** จองโต๊ะ — โต๊ะกลมกับเก้าอี้สองตัว เทียน และป้ายจอง (บนพื้นมืด) */
export function ReserveArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 140" className={className} aria-hidden="true">
      {/* แสงเทียน */}
      <circle cx="120" cy="52" r="34" fill={c("apricot")} opacity="0.12" />
      {/* เก้าอี้ซ้าย */}
      <path d="M44 62 q0-14 14-14 h6 v56" fill="none" stroke={c("ink-edge")} strokeWidth="6" strokeLinecap="round" />
      <path d="M50 92 h26 M54 92 v30 M72 92 v30" stroke={c("ink-edge")} strokeWidth="6" strokeLinecap="round" />
      {/* เก้าอี้ขวา */}
      <path d="M196 62 q0-14 -14-14 h-6 v56" fill="none" stroke={c("ink-edge")} strokeWidth="6" strokeLinecap="round" />
      <path d="M190 92 h-26 M186 92 v30 M168 92 v30" stroke={c("ink-edge")} strokeWidth="6" strokeLinecap="round" />
      {/* โต๊ะ */}
      <ellipse cx="120" cy="84" rx="48" ry="9" fill={c("apricot")} />
      <path d="M120 93 v30 M104 124 h32" stroke={c("apricot")} strokeWidth="6" strokeLinecap="round" />
      {/* เทียน */}
      <rect x="114" y="58" width="12" height="22" rx="3" fill={c("cream")} />
      <path d="M120 44 q7 8 0 14 q-7 -6 0 -14z" fill={c("apricot")} />
      {/* ป้ายจอง */}
      <rect x="138" y="66" width="24" height="16" rx="3" fill={c("cream")} />
      <path d="M143 72 h14 M143 77 h9" stroke={c("ink-line")} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** สาขาของเรา — หน้าร้านเบเกอรี่ กันสาดลายทาง และหมุดแผนที่ (บนพื้นเขียวอ่อน) */
export function BranchArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 140" className={className} aria-hidden="true">
      {/* ตัวร้าน */}
      <rect x="54" y="52" width="132" height="76" rx="6" fill={c("cream")} />
      {/* กันสาด */}
      <path d="M48 52 h144 l-8 -22 h-128z" fill={c("success")} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          d={`M${48 + i * 24} 52 q12 14 24 0`}
          fill={i % 2 === 0 ? c("success") : c("cream")}
          stroke={c("success")}
          strokeWidth="2"
        />
      ))}
      {/* ประตูและหน้าต่าง */}
      <rect x="70" y="80" width="30" height="48" rx="4" fill={c("success-ink")} />
      <circle cx="94" cy="104" r="2" fill={c("cream")} />
      <rect x="112" y="78" width="58" height="30" rx="4" fill={c("success-soft")} stroke={c("success")} strokeWidth="3" />
      {/* ขนมในตู้ */}
      <path d="M120 102 q8 -12 16 0z" fill={c("apricot")} />
      <path d="M142 102 q8 -12 16 0z" fill={c("brick")} />
      {/* หมุดแผนที่ */}
      <path d="M200 36 c-10 0 -17 8 -17 17 c0 13 17 28 17 28 s17 -15 17 -28 c0 -9 -7 -17 -17 -17z" fill={c("brick")} />
      <circle cx="200" cy="53" r="6" fill={c("cream")} />
    </svg>
  );
}

/** ทานที่ร้าน — กาแฟร้อนกับครัวซองต์บนจาน และบิลโต๊ะ (บนพื้นขาว) */
export function DineInArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 140" className={className} aria-hidden="true">
      {/* จาน */}
      <ellipse cx="96" cy="112" rx="62" ry="12" fill={c("sand")} />
      <ellipse cx="96" cy="108" rx="52" ry="9" fill={c("line")} />
      {/* ครัวซองต์ */}
      <path d="M52 104 q44 -48 88 0 q-12 -4 -18 0 q-8 -10 -14 0 q-12 -8 -24 0 q-6 -10 -14 0 q-8 -4 -18 0z" fill={c("apricot")} />
      <path d="M78 92 q4 -10 10 -14 M96 88 q0 -10 2 -16 M114 92 q-2 -10 -8 -16" stroke={c("brick")} strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* แก้วกาแฟ */}
      <path d="M160 70 h40 l-4 40 a6 6 0 0 1 -6 5 h-20 a6 6 0 0 1 -6 -5z" fill={c("brick")} />
      <path d="M199 80 q14 0 14 12 q0 12 -16 12" fill="none" stroke={c("brick")} strokeWidth="5" />
      <ellipse cx="180" cy="70" rx="20" ry="5" fill={c("ink-soft")} />
      {/* ไอร้อน */}
      <path d="M172 58 q-6 -8 0 -16 q6 -8 0 -16 M188 58 q-6 -8 0 -16 q6 -8 0 -16" fill="none" stroke={c("line-strong")} strokeWidth="3" strokeLinecap="round" />
      {/* จานรอง */}
      <ellipse cx="180" cy="118" rx="30" ry="5" fill={c("line-strong")} />
    </svg>
  );
}

/** เมนูทั้งหมด — ชั้นขนม: เค้กชิ้น ขนมปัง และคัพเค้ก (บนพื้นขาว) */
export function MenuArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 240 140" className={className} aria-hidden="true">
      {/* ชั้นวาง */}
      <rect x="20" y="118" width="200" height="8" rx="4" fill={c("line-strong")} />
      {/* เค้กชิ้น */}
      <path d="M34 116 v-38 l56 -16 v54z" fill={c("cream")} stroke={c("line-strong")} strokeWidth="2" />
      <path d="M34 92 l56 -12 v10 l-56 12z" fill={c("brick")} />
      <path d="M34 78 l56 -16 q-24 -10 -56 16z" fill={c("warn-line")} />
      <circle cx="66" cy="62" r="6" fill={c("error")} />
      {/* ขนมปังก้อน */}
      <path d="M100 116 v-26 q0 -24 34 -24 q34 0 34 24 v26z" fill={c("apricot")} />
      <path d="M118 78 l8 10 M134 74 l8 10 M150 78 l8 10" stroke={c("brick")} strokeWidth="4" strokeLinecap="round" />
      {/* คัพเค้ก */}
      <path d="M178 116 l-6 -30 h40 l-6 30z" fill={c("brick")} />
      <path d="M170 88 q0 -24 22 -24 q22 0 22 24z" fill={c("cream")} stroke={c("line-strong")} strokeWidth="2" />
      <circle cx="192" cy="60" r="5" fill={c("error")} />
    </svg>
  );
}
