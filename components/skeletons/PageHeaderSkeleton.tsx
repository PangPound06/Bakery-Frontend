import { cx, Skeleton } from "@/components/ds";

/** โครงร่างหัวหน้าแบบ PageHeader: [<] หัวข้อ + บรรทัดรอง */
export default function PageHeaderSkeleton({ back = true, sub = true, className }: { back?: boolean; sub?: boolean; className?: string }) {
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2">
        {back && <Skeleton className="size-6 rounded-md" />}
        <Skeleton className="h-8 w-44 sm:h-9 sm:w-56" />
      </div>
      {sub && <Skeleton className={cx("h-3.5 w-32", back && "ml-8")} />}
    </div>
  );
}
