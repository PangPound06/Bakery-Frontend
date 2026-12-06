import { cx, Skeleton } from "@/components/ds";

/** โครงร่างรายการแบบแถว (คำสั่งซื้อ, การจอง, ตะกร้า ฯลฯ) — รูปย่อซ้าย ข้อความ 2 บรรทัด ราคาขวา */
export default function ListRowsSkeleton({
  rows = 3,
  thumb = true,
  className,
  rowClassName = "rounded-[24px] border border-line bg-white p-3.5",
}: {
  rows?: number;
  thumb?: boolean;
  className?: string;
  rowClassName?: string;
}) {
  return (
    <div className={cx("flex flex-col gap-3", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cx("flex items-center gap-4", rowClassName)}>
          {thumb && <Skeleton className="size-16 flex-none rounded-[18px] sm:size-20" />}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
          <Skeleton className="h-4 w-14 flex-none" />
        </div>
      ))}
    </div>
  );
}
