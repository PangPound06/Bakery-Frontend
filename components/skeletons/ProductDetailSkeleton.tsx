import { Skeleton, SkeletonScreen } from "@/components/ds";

/** หน้าสินค้า — มือถือ/iPad ตาม CompactCard · จอคอม (xl) ตาม ClassicCard */
export default function ProductDetailSkeleton() {
  return (
    <SkeletonScreen>
      {/* มือถือ/iPad */}
      <div className="mx-auto flex max-w-[34rem] flex-col gap-3 px-4 pt-4 pb-(--nav-bottom) lg:pb-8 xl:hidden low:max-w-[50rem]">
        <Skeleton className="h-6 w-24" />
        <div className="overflow-hidden rounded-[24px] border border-line bg-white low:flex">
          <Skeleton className="aspect-square rounded-none low:aspect-auto low:w-1/3 low:flex-none low:md:w-2/5" />
          <div className="flex min-w-0 flex-1 flex-col gap-2.5 px-4 py-3.5 sm:px-5">
            <div className="flex items-start justify-between gap-2">
              <Skeleton className="h-6 w-3/5" />
              <Skeleton className="size-10 rounded-full" />
            </div>
            <div className="flex gap-1.5">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-2/3" />
            <div className="mt-1 flex gap-2.5">
              <Skeleton className="h-11 w-28 rounded-full" />
              <Skeleton className="h-11 flex-1 rounded-full" />
            </div>
          </div>
        </div>
      </div>

      {/* จอคอม */}
      <div className="mx-auto hidden max-w-6xl px-4 pt-6 pb-8 xl:block">
        <Skeleton className="mb-8 h-4 w-64" />
        <div className="grid grid-cols-2 overflow-hidden rounded-[32px] border border-line bg-white">
          <Skeleton className="min-h-[520px] rounded-none" />
          <div className="flex flex-col gap-5 p-10">
            <Skeleton className="h-11 w-3/4" />
            <div className="flex items-center gap-4">
              <Skeleton className="h-9 w-32" />
              <Skeleton className="h-7 w-20 rounded-full" />
              <Skeleton className="ml-auto size-12 rounded-full" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
            <Skeleton className="mt-auto h-14 rounded-full" />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
