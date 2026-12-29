"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { ButtonLink, Skeleton, SkeletonRegion, StatusChip } from "@/components/ds";
import PageHeader from "@/components/layout/PageHeader";
import StepBar from "@/components/notifications/StepBar";
import { DELIVERED, etaMinutes, formatDistance, SHIPPING, type Delivery } from "@/lib/delivery";
import { fetchRoad, type Road } from "@/lib/delivery/road";
import { useRoadRoute, type RoadRoute } from "@/lib/delivery/useRoadRoute";
import { useTracking } from "@/lib/delivery/useTracking";
import { timeAgo } from "@/lib/notifications/time";
import { MapLockToggle, useMapTouchLock } from "@/components/delivery/MapTouchLock";
import { t } from "@/lib/i18n";

const DeliveryMap = dynamic(() => import("@/components/delivery/DeliveryMap"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

/** ตำแหน่งไรเดอร์เก่ากว่านี้ระหว่างกำลังส่ง = อาจไม่ใช่ตำแหน่งจริงแล้ว (ไรเดอร์ส่ง GPS ทุก 5 วินาที) */
const RIDER_STALE_MS = 10 * 60_000;
const isStale = (iso: string | null) => iso !== null && Date.now() - new Date(iso).getTime() > RIDER_STALE_MS;

/** ขั้นตอนคำสั่งซื้อ 5 ขั้น (ตรงกับการแจ้งเตือน) — ติดตามได้ช่วงขั้น 4 */
const ORDER_STEPS = 5;
const STEP_OF: Record<string, number> = { confirmed: 2, preparing: 3, [SHIPPING]: 4, [DELIVERED]: 5 };

const SOURCE_LABEL: Record<string, string> = {
  astar: "A* (คำนวณเองจากข้อมูลถนน OpenStreetMap)",
  osrm: "OSRM (เส้นทางตามถนนจาก OpenStreetMap)",
  straight: "เส้นตรง (ยังหาเส้นทางบนถนนไม่ได้)",
};

/**
 * ติดตามการจัดส่ง — เข้าจากปุ่ม "ติดตามการจัดส่ง" ในหน้าออเดอร์ หรือการแจ้งเตือน "กำลังจัดส่ง"
 * แผนที่ซ้าย/บน · สถานะ เวลาถึงโดยประมาณ ระยะที่เหลือ ขวา/ล่าง · อัปเดตเองทุก 5 วินาที
 */
export default function TrackDeliveryPage() {
  const code = decodeURIComponent(String(useParams().code ?? ""));
  const state = useTracking(code);

  return (
    <div className="min-h-screen bg-cream py-8 font-body text-ink">
      <div className="mx-auto max-w-5xl px-4 pb-(--nav-bottom) lg:pb-8">
        <PageHeader
          className="mb-5 sm:mb-8"
          title={t("ติดตามการจัดส่ง")}
          sub={t("คำสั่งซื้อ #{code}", { code })}
          backHref="/user/orders"
          backLabel={t("กลับไปหน้าออเดอร์")}
        />
        {state.status === "loading" && <TrackingSkeleton />}
        {state.status === "missing" && <Missing />}
        {state.status === "ready" && <Tracking delivery={state.delivery} />}
      </div>
    </div>
  );
}

function Tracking({ delivery: d }: { delivery: Delivery }) {
  const shipping = d.orderStatus === SHIPPING;
  const delivered = d.orderStatus === DELIVERED;
  const route = useRoadRoute(d);
  const minutes = etaMinutes(route.etaSeconds);
  const step = STEP_OF[d.orderStatus] ?? 1;
  const lock = useMapTouchLock();
  const riderStale = shipping && isStale(d.riderUpdatedAt);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="h-[320px] overflow-hidden rounded-[24px] border border-line bg-sand sm:h-[420px] lg:h-[520px] short:h-[240px]">
          <DeliveryMap
            origin={d.origin}
            destination={d.destination}
            rider={d.rider}
            route={route}
            dragLocked={lock.locked}
            wheelZoom={false}
          />
        </div>
        {lock.touch && (
          <div className="flex flex-wrap items-center gap-3">
            <MapLockToggle lock={lock} />
            {lock.locked && <p className="m-0 text-[13px] text-muted">{t("ปัดผ่านแผนที่เพื่อเลื่อนหน้าได้ · ใช้สองนิ้วซูม")}</p>}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <section className="flex flex-col gap-3 rounded-[24px] border border-line bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="m-0 text-lg font-bold">
              {delivered ? t("จัดส่งสำเร็จ") : shipping ? t("ไรเดอร์กำลังไปส่ง") : t("ร้านกำลังเตรียมออกส่ง")}
            </h2>
            <StatusChip tone={delivered ? "success" : "warning"} live={shipping}>
              {delivered ? t("ส่งแล้ว") : shipping ? t("กำลังจัดส่ง") : t("รอออกส่ง")}
            </StatusChip>
          </div>
          <StepBar step={step} total={ORDER_STEPS} tone={delivered ? "success" : "progress"} />

          {/* ไม่มีหมุดปลายทาง = คำนวณเวลา/ระยะไม่ได้ — ไม่แสดงกล่องว่าง "–" */}
          {shipping && d.destination && (
            <dl className="m-0 grid grid-cols-2 gap-3">
              <Stat label={t("ถึงในอีกประมาณ")} value={minutes === null ? "–" : t("{n} นาที", { n: minutes })} />
              <Stat label={t("ระยะทางที่เหลือ")} value={formatDistance(route.remainingMeters)} />
            </dl>
          )}

          {riderStale ? (
            <p role="status" className="m-0 rounded-2xl border border-warn-line bg-warn-bg px-3 py-2 text-[13px] text-warn-ink">
              {t("ตำแหน่งไรเดอร์ไม่ได้อัปเดตมาสักพัก (ล่าสุด {when}) ตำแหน่งบนแผนที่อาจไม่ใช่ตำแหน่งจริง สอบถามร้านได้ที่ 02-587-9990", {
                when: timeAgo(d.riderUpdatedAt),
              })}
            </p>
          ) : (
            <p className="m-0 text-[13px] text-muted">
              {!shipping
                ? delivered
                  ? t("ขอบคุณที่สั่งกับ Pound Bakery")
                  : t("แผนที่จะเริ่มแสดงตำแหน่งไรเดอร์เมื่อร้านออกส่ง")
                : d.riderUpdatedAt
                  ? t("ตำแหน่งไรเดอร์อัปเดต {when}", { when: timeAgo(d.riderUpdatedAt) })
                  : t("รอไรเดอร์เปิดตำแหน่ง…")}
            </p>
          )}
        </section>

        <section className="flex flex-col gap-2 rounded-[24px] border border-line bg-white p-5 text-sm">
          <Row label={t("ส่งถึง")} value={[d.receiverName, d.receiverAddress].filter(Boolean).join(" · ") || "–"} />
          {d.originName && <Row label={t("ออกจากสาขา")} value={d.originName} />}
          {!d.destination && (
            <p className="m-0 text-[13px] text-muted">{t("คำสั่งซื้อนี้ไม่ได้ปักหมุดปลายทาง จึงแสดงเส้นทาง เวลาถึง และระยะทางไม่ได้")}</p>
          )}
        </section>

        {d.routeSource && <RouteCompare delivery={d} route={route} />}
      </div>
    </div>
  );
}

/** เส้นทางที่ใช้ + ผล A* ของเราเทียบกับ OSRM (ถาม OSRM ตอนกดเปิดเท่านั้น — บริการฟรีจำกัดจำนวนครั้ง) */
function RouteCompare({ delivery: d, route }: { delivery: Delivery; route: RoadRoute }) {
  const [osrm, setOsrm] = useState<Road | null>();

  const compare = async () => {
    if (osrm || !d.origin || !d.destination) return;
    setOsrm(undefined);
    setOsrm(await fetchRoad(d.origin, d.destination));
  };

  return (
    <details
      onToggle={(e) => e.currentTarget.open && void compare()}
      className="rounded-[24px] border border-line bg-white p-5 text-sm"
    >
      <summary className="cursor-pointer font-semibold">{t("เส้นทางนี้คำนวณอย่างไร")}</summary>
      <div className="mt-3 flex flex-col gap-2">
        <Row label={t("ใช้เส้นทางจาก")} value={t(SOURCE_LABEL[route.source ?? "straight"])} />
        <Row label={t("ระยะทางทั้งหมด")} value={formatDistance(route.totalMeters)} />
        <Row
          label={t("A* (เน้นระยะสั้น)")}
          value={
            d.astarMeters === null
              ? t("ไม่ได้คำนวณ (ไกลเกิน 35 กม. หรือดึงข้อมูลถนนไม่ได้)")
              : t("{distance} · เปิดดู {nodes} จุด", { distance: formatDistance(d.astarMeters), nodes: d.astarNodes ?? 0 })
          }
        />
        <Row
          label={t("OSRM (เน้นเวลา)")}
          value={
            osrm
              ? t("{distance} · ประมาณ {minutes} นาที", {
                  distance: formatDistance(osrm.meters),
                  minutes: etaMinutes(osrm.seconds) ?? 0,
                })
              : osrm === null || !d.origin || !d.destination
                ? t("ไม่มีข้อมูล")
                : t("กำลังโหลด...")
          }
        />
        {!!d.speedMps && (
          <Row
            label={t("เวลาถึงคิดจาก")}
            value={t(
              d.speedMeasured
                ? "ความเร็วเฉลี่ยจากการส่งจริง 7 วันล่าสุด {speed} กม./ชม."
                : "ความเร็วโดยประมาณ {speed} กม./ชม. (ข้อมูลการส่งจริงยังไม่พอ)",
              { speed: Math.round(d.speedMps * 3.6) },
            )}
          />
        )}
      </div>
    </details>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-warn-bg p-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="m-0 mt-0.5 text-xl font-bold">{value}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <p className="m-0 flex gap-3">
      <span className="w-36 flex-none text-muted">{label}</span>
      <span className="min-w-0 break-words">{value}</span>
    </p>
  );
}

function Missing() {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[24px] border border-line bg-white p-6">
      <p className="m-0 text-lg font-semibold">{t("ไม่พบการจัดส่งของคำสั่งซื้อนี้")}</p>
      <p className="m-0 text-sm text-muted">{t("ติดตามได้เฉพาะคำสั่งซื้อแบบจัดส่งถึงบ้านของบัญชีนี้")}</p>
      <ButtonLink href="/user/orders" variant="secondary">
        {t("กลับไปหน้าออเดอร์")}
      </ButtonLink>
    </div>
  );
}

function TrackingSkeleton() {
  return (
    <SkeletonRegion className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <Skeleton className="h-[320px] rounded-[24px] sm:h-[420px] lg:h-[520px] short:h-[240px]" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-44 rounded-[24px]" />
        <Skeleton className="h-24 rounded-[24px]" />
      </div>
    </SkeletonRegion>
  );
}
