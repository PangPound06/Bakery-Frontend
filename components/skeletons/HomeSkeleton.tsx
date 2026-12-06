import { cx, Skeleton, SkeletonScreen } from "@/components/ds";
import { ProductCardSkeleton, ProductGridSkeleton } from "./ProductGridSkeleton";

/** ความกว้างชิปหมวดหมู่สลับกัน ให้ดูเป็นคำจริงไม่ใช่บล็อกเท่ากันหมด */
const CHIP_WIDTHS = ["w-16", "w-20", "w-24", "w-20", "w-24"];

/** หน้าแรก — มือถือ/iPad ตามโครง AppHome · จอคอม (xl) ตามหน้าแรกแบบเดิม */
export default function HomeSkeleton() {
  return (
    <SkeletonScreen>
      <div className="mx-auto flex max-w-[920px] flex-col gap-[18px] px-5 pt-8 pb-10 sm:px-8 md:gap-6 md:pt-10 xl:hidden">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-56 sm:h-9" />
        </div>
        <div className="grid gap-[18px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-4">
          <Skeleton className="h-[60px] rounded-[20px]" />
          <Skeleton className="h-12 rounded-full md:h-[60px]" />
        </div>
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          <Skeleton className="h-36 rounded-[24px] md:h-44" />
          <Skeleton className="h-36 rounded-[24px] md:h-44" />
        </div>
        <div className="flex gap-2 overflow-hidden">
          {CHIP_WIDTHS.map((w, i) => (
            <Skeleton key={i} className={cx("h-[38px] flex-none rounded-full", w)} />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-36" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <ProductCardSkeleton />
            <ProductCardSkeleton />
            <div className="hidden md:block">
              <ProductCardSkeleton />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto hidden max-w-[1240px] flex-col gap-10 px-6 pt-18 pb-16 xl:flex">
        <div className="flex items-end gap-10">
          <div className="flex flex-[999_1_560px] flex-col gap-4">
            <Skeleton className="h-24 w-[85%] rounded-2xl" />
            <Skeleton className="h-24 w-[60%] rounded-2xl" />
          </div>
          <div className="flex flex-[1_1_320px] flex-col gap-3 pb-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <div className="mt-3 flex gap-3">
              <Skeleton className="h-12 w-36 rounded-full" />
              <Skeleton className="h-12 w-36 rounded-full" />
            </div>
          </div>
        </div>
        <div className="grid auto-rows-[260px] grid-cols-4 gap-4">
          <Skeleton className="col-span-2 row-span-2 rounded-[32px]" />
          <Skeleton className="rounded-[32px]" />
          <Skeleton className="rounded-[32px]" />
          <Skeleton className="rounded-[32px]" />
          <Skeleton className="rounded-[32px]" />
        </div>
        <ProductGridSkeleton count={4} />
      </div>
    </SkeletonScreen>
  );
}
