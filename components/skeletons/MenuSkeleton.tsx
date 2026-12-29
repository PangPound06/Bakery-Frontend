import { cx, Skeleton, SkeletonScreen } from "@/components/ds";
import { ProductGridSkeleton } from "./ProductGridSkeleton";

const CHIP_WIDTHS = ["w-24", "w-20", "w-20", "w-24", "w-16"];

/** แถวชิปตัวกรอง (หมวดหมู่/ประเภท) พร้อมหัวข้อเล็ก */
function ChipRowSkeleton({ chipClassName }: { chipClassName: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Skeleton className="h-3 w-14" />
      <div className="flex gap-2 overflow-hidden">
        {CHIP_WIDTHS.map((w, i) => (
          <Skeleton key={i} className={cx("flex-none", chipClassName, w)} />
        ))}
      </div>
    </div>
  );
}

/** หน้าเมนู — โครงเดียวกันทุกขนาดจอ (หน้าเมนูใช้ layout เดียวแบบ responsive) */
export default function MenuSkeleton() {
  return (
    <SkeletonScreen>
      <div className="mx-auto max-w-[1240px] px-5 pt-8 pb-44 sm:px-6 lg:pt-14 lg:pb-28 short:pt-5 short:pb-28">
        <Skeleton className="mb-2 h-3.5 w-20" />
        <Skeleton className="mb-6 h-9 w-40 sm:h-12 sm:w-56 xl:h-16 xl:w-72" />
        <Skeleton className="mb-4 h-12 max-w-xl rounded-full" />
        <div className="mb-6 flex flex-col gap-3">
          <ChipRowSkeleton chipClassName="h-11 rounded-full" />
          <ChipRowSkeleton chipClassName="h-9 rounded-lg" />
        </div>
        <ProductGridSkeleton />
      </div>
    </SkeletonScreen>
  );
}
