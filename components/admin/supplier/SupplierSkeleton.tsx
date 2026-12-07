/** โครงหน้าระหว่างโหลดครั้งแรก — ตำแหน่ง/ขนาดเดียวกับหน้าจริง (ไม่กระโดดตอนข้อมูลมา) */
export default function SupplierSkeleton() {
  const block = "rounded-xl bg-amber-100/70 motion-safe:animate-pulse";
  return (
    <div role="status" aria-busy="true" className="min-h-screen bg-amber-50 p-3 md:p-6">
      <span className="sr-only">กำลังโหลดข้อมูล Supplier…</span>
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <div className={`${block} h-7 w-48 md:w-64`} />
          <div className={`${block} h-4 w-40`} />
        </div>
        <div className={`${block} h-10 w-28`} />
      </div>
      <div className="grid grid-cols-3 gap-2 md:gap-4 mb-6">
        {[0, 1, 2].map((i) => <div key={i} className={`${block} h-20 md:h-24`} />)}
      </div>
      <div className="bg-white rounded-2xl border border-amber-100 p-3 md:p-5 space-y-3">
        <div className={`${block} h-9 w-full max-w-md`} />
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`${block} h-12`} />)}
      </div>
    </div>
  );
}
