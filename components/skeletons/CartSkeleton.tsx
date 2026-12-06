import { Skeleton, SkeletonScreen } from "@/components/ds";
import ListRowsSkeleton from "./ListRowsSkeleton";
import PageHeaderSkeleton from "./PageHeaderSkeleton";

/** การ์ดสรุปยอด (ตะกร้า/ชำระเงิน) — หัวข้อ + บรรทัดยอด + ปุ่มหลัก */
export function SummaryCardSkeleton() {
  return (
    <div className="flex w-full min-w-0 flex-col gap-4 rounded-[24px] border border-line bg-white p-5 sm:p-6 lg:w-auto lg:flex-[1_1_340px]">
      <Skeleton className="h-5 w-32" />
      <div className="flex flex-col gap-3 border-t border-line pt-4">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex justify-between">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-16" />
          </div>
        ))}
      </div>
      <Skeleton className="h-12 rounded-full" />
    </div>
  );
}

/** หน้าตะกร้า — รายการสินค้าซ้าย สรุปยอดขวา (จอเล็กเรียงลงล่าง) */
export default function CartSkeleton() {
  return (
    <SkeletonScreen>
      <div className="mx-auto max-w-[1240px] px-5 pt-8 pb-10 sm:px-6 lg:pt-14 lg:pb-24">
        <PageHeaderSkeleton className="mb-5 lg:mb-10" />
        <div className="flex flex-wrap items-start gap-8 lg:gap-10">
          <ListRowsSkeleton rows={3} className="min-w-0 flex-[999_1_560px] gap-3.5" rowClassName="rounded-[28px] border border-line bg-white p-3.5" />
          <SummaryCardSkeleton />
        </div>
      </div>
    </SkeletonScreen>
  );
}
