/** โครงหน้าระหว่างโหลดครั้งแรก — ตำแหน่ง/ขนาดเดียวกับหน้าจริง */
export default function StaffSkeleton() {
  const block = "rounded-xl bg-amber-100/70 motion-safe:animate-pulse";
  return (
    <div role="status" aria-busy="true" className="min-h-screen bg-amber-50 p-4 md:p-6">
      <span className="sr-only">กำลังโหลดรายชื่อพนักงาน…</span>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="space-y-2">
            <div className={`${block} h-8 w-56 md:w-72`} />
            <div className={`${block} h-4 w-40`} />
          </div>
          <div className={`${block} h-10 w-32`} />
        </div>
        <div className="flex gap-3 mb-5 overflow-hidden">
          {[0, 1, 2, 3].map((i) => <div key={i} className={`${block} h-16 w-36 shrink-0`} />)}
        </div>
        <div className={`${block} h-11 mb-4`} />
        <div className="bg-white rounded-xl p-4 space-y-3">
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`${block} h-12`} />)}
        </div>
      </div>
    </div>
  );
}
