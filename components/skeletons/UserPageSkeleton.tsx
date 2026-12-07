import { Skeleton, SkeletonScreen } from "@/components/ds";
import { USER_SIDEBAR_ITEMS } from "@/components/user/UserSidebar";
import ListRowsSkeleton from "./ListRowsSkeleton";
import PageHeaderSkeleton from "./PageHeaderSkeleton";
import { ProductGridSkeleton } from "./ProductGridSkeleton";

export type UserPageVariant = "list" | "grid" | "form";

/** ฟอร์ม (ข้อมูลส่วนตัว/ตั้งค่า/ค้นหา) — ป้ายชื่อ + ช่องกรอก + ปุ่ม */
export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="flex flex-col gap-5">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-12 rounded-2xl" />
        </div>
      ))}
      <Skeleton className="h-12 w-40 rounded-full" />
    </div>
  );
}

const CONTENT: Record<UserPageVariant, React.ReactNode> = {
  list: <ListRowsSkeleton rows={4} thumb={false} rowClassName="rounded-2xl border border-line p-4" />,
  grid: <ProductGridSkeleton count={4} className="grid grid-cols-2 gap-3 sm:gap-4" />,
  form: <FormSkeleton />,
};

/**
 * หน้าในบัญชี (/user/*) — หัวหน้า + เมนูข้าง (iPad ขึ้นไป) + การ์ดเนื้อหา
 * โครงเดียวกับหน้าจริง: max-w-4xl, grid md:4 คอลัมน์ เมนูข้าง 1 เนื้อหา 3
 */
export default function UserPageSkeleton({ variant }: { variant: UserPageVariant }) {
  return (
    <SkeletonScreen className="py-8">
      <div className="mx-auto max-w-4xl px-4">
        <PageHeaderSkeleton className="mb-5 sm:mb-8" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
          <div className="hidden flex-col gap-2 rounded-2xl bg-white p-4 shadow-lg md:col-span-1 md:flex">
            {Array.from({ length: USER_SIDEBAR_ITEMS }, (_, i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-lg md:col-span-3">{CONTENT[variant]}</div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
