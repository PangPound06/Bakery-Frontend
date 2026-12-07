"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { api } from "@/lib/api";
import type { Branch } from "./StoreLocationMap";
import { t } from "@/lib/i18n";
import { Skeleton, SkeletonRegion } from "@/components/ds";
import { ListRowsSkeleton } from "@/components/skeletons";

const StoreLocationMap = dynamic(() => import("./StoreLocationMap"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

export default function StoreLocationSection() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [focus, setFocus] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const d = await api.get<{ branches: Branch[] }>("/api/store/branches", {
          noAuth: true,
        });
        setBranches(d.branches || []);
      } catch {
        // แยกกรณี "โหลดไม่ได้" ออกจาก "ไม่มีสาขา" — ไม่งั้น backend ล่มจะดูเหมือนร้านไม่มีสาขา
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 pb-12 sm:px-6 lg:px-12">
      {/* หัวแบบเดียวกับหน้าบัญชี (PageHeader) ทุกขนาดจอ — ปุ่ม < ย้อนไปหน้าที่มา */}
      <PageHeader
        className="mb-5 sm:mb-8"
        title={t("ที่ตั้งร้าน")}
        sub={`${t("ทั้งหมด")} ${branches.length} ${t("สาขา")}`}
        backHref="/"
        backLabel={t("กลับหน้าหลัก")}
      />

      {loading ? (
        <SkeletonRegion className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-[320px] rounded-2xl sm:h-[460px] lg:col-span-2" />
          <ListRowsSkeleton rows={3} thumb={false} rowClassName="rounded-2xl border border-line bg-white p-4" />
        </SkeletonRegion>
      ) : loadFailed ? (
        <div className="h-[200px] rounded-2xl bg-white/60 flex items-center justify-center text-error">
          {t("โหลดข้อมูลสาขาไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")}
        </div>
      ) : branches.length === 0 ? (
        <div className="h-[200px] rounded-2xl bg-white/60 flex items-center justify-center text-muted">
          {t("ยังไม่มีข้อมูลสาขา")}
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* แผนที่ */}
          <div className="lg:col-span-2 h-[320px] sm:h-[460px] rounded-2xl overflow-hidden shadow-sm border border-line">
            <StoreLocationMap branches={branches} focus={focus} />
          </div>

          {/* รายการสาขา */}
          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
            {branches.map((b) => {
              const dir = `https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`;
              const isFocus = focus?.id === b.id;
              return (
                <div
                  key={b.id}
                  onClick={() => setFocus(b)}
                  className={`cursor-pointer bg-white rounded-2xl p-4 shadow-sm border transition-colors ${
                    isFocus
                      ? "border-line-strong ring-2 ring-warn-line"
                      : "border-line hover:border-line-strong"
                  }`}
                >
                  <h3 className="font-bold text-ink flex items-center gap-2">
                    <span>📍</span> {b.name}
                  </h3>
                  {b.address ? (
                    <p className="text-sm text-subtle mt-1">{b.address}</p>
                  ) : null}
                  <div className="mt-2 space-y-1 text-sm text-subtle">
                    {b.hours ? <p>🕒 {b.hours}</p> : null}
                    {b.phone ? (
                      <p>
                        📞{" "}
                        <a
                          href={`tel:${b.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-brick hover:underline"
                        >
                          {b.phone}
                        </a>
                      </p>
                    ) : null}
                  </div>
                  <a
                    href={dir}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-block mt-3 px-4 py-1.5 rounded-lg bg-brick hover:bg-brick-hover text-white text-sm font-semibold transition-colors"
                  >
                    {t("นำทางไปสาขานี้")}
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
