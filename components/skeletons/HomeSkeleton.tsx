import { cx, Skeleton, SkeletonScreen } from "@/components/ds";
import { ProductCardSkeleton } from "./ProductGridSkeleton";

/** ความกว้างชิปหมวดหมู่สลับกัน ให้ดูเป็นคำจริงไม่ใช่บล็อกเท่ากันหมด */
const CHIP_WIDTHS = ["w-16", "w-20", "w-24", "w-20", "w-24"];

/** หน้าแรก — มือถือ/iPad ตามโครง AppHome · จอคอม (xl) ตามโครง DesktopHome */
export default function HomeSkeleton() {
  return (
    <SkeletonScreen>
      <div className="mx-auto flex max-w-[920px] flex-col gap-[18px] px-5 pt-8 pb-10 sm:px-8 md:gap-6 md:pt-10 xl:hidden low:gap-4 low:pt-5">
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

      <div className="mx-auto hidden max-w-[1240px] flex-col gap-14 px-6 pt-14 pb-16 xl:flex">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] items-center gap-10">
          <div className="flex flex-col gap-4">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-24 w-[70%] rounded-2xl" />
            <Skeleton className="h-24 w-[90%] rounded-2xl" />
            <Skeleton className="h-4 w-4/5" />
            <div className="mt-3 flex gap-3">
              <Skeleton className="h-14 w-44 rounded-full" />
              <Skeleton className="h-14 w-40 rounded-full" />
            </div>
            <div className="mt-6 grid max-w-[460px] grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="mx-auto size-14 rounded-full" />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <Skeleton className="aspect-[5/4] w-full rounded-[28px]" />
            <Skeleton className="h-14 w-80 rounded-full" />
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <Skeleton className="h-10 w-56" />
          <div className="grid grid-cols-5 gap-4">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="aspect-[4/4] rounded-[20px]" />
            ))}
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
