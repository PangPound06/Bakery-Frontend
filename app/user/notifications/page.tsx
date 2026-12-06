"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, SkeletonRegion } from "@/components/ds";
import PageHeader from "@/components/layout/PageHeader";
import NotificationItem from "@/components/notifications/NotificationItem";
import { ListRowsSkeleton } from "@/components/skeletons";
import { markAllNotificationsRead, useNotifications } from "@/lib/notifications";
import { t } from "@/lib/i18n";

/**
 * การแจ้งเตือนทั้งหมด — แต่ละรายการบอกว่ากระบวนการไหน ถึงขั้นตอนไหนแล้ว
 * (คำสั่งซื้อ · คำขอยกเลิก · จองโต๊ะ · รอบอาหารทานที่ร้าน) อัปเดตเองทุก 15 วินาที
 */
export default function NotificationsPage() {
  const router = useRouter();
  const { items, unread, loaded } = useNotifications();

  useEffect(() => {
    if (!localStorage.getItem("token")) router.replace("/login");
  }, [router]);

  return (
    <div className="min-h-screen bg-cream py-8 font-body">
      <div className="mx-auto max-w-2xl px-4">
        <PageHeader
          className="mb-5 sm:mb-8"
          title={t("การแจ้งเตือน")}
          sub={unread > 0 ? t("{unread} รายการใหม่", { unread }) : t("อ่านครบแล้ว")}
          backHref="/user"
          backLabel={t("กลับไปหน้าบัญชี")}
          right={
            unread > 0 && (
              <Button variant="secondary" size="sm" onClick={markAllNotificationsRead}>
                {t("อ่านทั้งหมด")}
              </Button>
            )
          }
        />

        {!loaded ? (
          <SkeletonRegion>
            <ListRowsSkeleton rows={4} rowClassName="rounded-[20px] border border-line bg-white p-4" />
          </SkeletonRegion>
        ) : items.length === 0 ? (
          <div className="rounded-[28px] border-[1.5px] border-dashed border-line-strong px-6 py-14 text-center">
            <p className="m-0 mb-1 text-lg font-semibold">{t("ยังไม่มีการแจ้งเตือน")}</p>
            <p className="m-0 text-sm text-muted">
              {t("เมื่อคำสั่งซื้อ การจอง หรือรอบอาหารของคุณคืบหน้า จะแจ้งให้ทราบที่นี่")}
            </p>
          </div>
        ) : (
          <ul aria-label={t("การแจ้งเตือน")} className="m-0 flex list-none flex-col gap-2.5 p-0">
            {items.map((n) => (
              <NotificationItem key={n.id} notification={n} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
