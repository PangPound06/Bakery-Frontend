import { Skeleton, SkeletonScreen } from "@/components/ds";
import { ProductGridSkeleton } from "./ProductGridSkeleton";

/** หน้าหมวดสินค้า (/[category]) — ภาพปกเต็มกว้าง + กริดสินค้า */
export default function CategorySkeleton() {
  return (
    <SkeletonScreen className="bg-warn-bg">
      <Skeleton className="h-[55vh] rounded-none sm:h-[65vh]" />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-12">
        <Skeleton className="mb-6 h-8 w-48" />
        <ProductGridSkeleton
          count={8}
          className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4"
        />
      </div>
    </SkeletonScreen>
  );
}
