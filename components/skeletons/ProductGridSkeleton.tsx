import { cx, Skeleton } from "@/components/ds";

/** โครงร่างการ์ดสินค้า — สัดส่วนเดียวกับ ProductCard (รูป 4:3 + ชื่อ + ราคา + ปุ่ม +) */
export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[22px] border border-line bg-white sm:rounded-[26px]">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="flex flex-col gap-2 p-3 sm:p-4">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-3/5" />
        <div className="mt-2 flex items-center justify-between">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="size-9 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/** ค่าเริ่มต้น = กริดเดียวกับหน้าเมนู (มือถือ 2 คอลัมน์ · iPad 3 · จอคอมเต็มแถวละ 260px) */
export const MENU_GRID =
  "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-[repeat(auto-fill,minmax(260px,1fr))] xl:gap-6";

export function ProductGridSkeleton({ count = 6, className = MENU_GRID }: { count?: number; className?: string }) {
  return (
    <div className={cx(className)}>
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
