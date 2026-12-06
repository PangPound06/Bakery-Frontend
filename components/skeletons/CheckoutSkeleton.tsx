import { Skeleton, SkeletonScreen } from "@/components/ds";
import { SummaryCardSkeleton } from "./CartSkeleton";
import PageHeaderSkeleton from "./PageHeaderSkeleton";

/** การ์ดหัวข้อ + ช่องเลือก (วิธีรับสินค้า / ผู้รับ / เวลารับ) */
function SectionSkeleton({ rows }: { rows: number }) {
  return (
    <div className="flex flex-col gap-3 rounded-[24px] border border-line bg-white p-5 sm:p-6">
      <Skeleton className="h-5 w-36" />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-14 rounded-2xl" />
      ))}
    </div>
  );
}

/** หน้าชำระเงิน — ฟอร์มซ้าย สรุปยอดขวา (จอเล็กเรียงลงล่าง) */
export default function CheckoutSkeleton() {
  return (
    <SkeletonScreen>
      <div className="mx-auto max-w-[1240px] px-4 pt-8 pb-28 sm:px-6 lg:pt-12 lg:pb-24">
        <PageHeaderSkeleton sub={false} className="mb-4" />
        <div className="flex flex-wrap items-start gap-8">
          <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
            <SectionSkeleton rows={2} />
            <SectionSkeleton rows={3} />
          </div>
          <SummaryCardSkeleton />
        </div>
      </div>
    </SkeletonScreen>
  );
}
