"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Button, ButtonLink, Dialog, Skeleton, SkeletonRegion, StatusChip } from "@/components/ds";
import PageHeader from "@/components/layout/PageHeader";
import {
  completeDelivery,
  errorOf,
  etaMinutes,
  fetchJobs,
  formatDistance,
  SHIPPING,
  startDelivery,
  type Delivery,
} from "@/lib/delivery";
import { useRiderBroadcast, type BroadcastState } from "@/lib/delivery/useRiderBroadcast";
import { useRequireAdmin } from "@/lib/useRequireAdmin";
import { t } from "@/lib/i18n";

const DeliveryMap = dynamic(() => import("@/components/delivery/DeliveryMap"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

/** รายการงานโหลดใหม่ทุกเท่านี้ (มีออเดอร์ใหม่พร้อมส่ง) */
const JOBS_POLL_MS = 30_000;

/**
 * หน้าไรเดอร์ (บัญชีแอดมินบนมือถือ) — BUSINESS_RULES.md ข้อ 11
 * เริ่มจัดส่ง → มือถือส่งตำแหน่งให้ลูกค้าเห็นบนแผนที่ → ส่งสำเร็จ
 */
export default function RiderPage() {
  useRequireAdmin();
  const [jobs, setJobs] = useState<Delivery[] | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [confirmDone, setConfirmDone] = useState<Delivery | null>(null);
  /** เพิ่มค่าเพื่อโหลดรายการใหม่ทันที (หลังกดเริ่มส่ง/ส่งสำเร็จ) */
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { ok, data } = await fetchJobs().catch(() => ({ ok: false, data: {} as Record<string, unknown> }));
      if (ok && !cancelled) setJobs((data.jobs as Delivery[]) ?? []);
    };
    void load();
    const timer = setInterval(() => void load(), JOBS_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [reloadKey]);

  const shipping = (jobs ?? []).filter((j) => j.orderStatus === SHIPPING);
  const broadcast = useRiderBroadcast(shipping.map((j) => j.orderId));

  const act = async (job: Delivery, action: (id: number) => ReturnType<typeof startDelivery>) => {
    setBusyId(job.orderId);
    setError("");
    const { ok, data } = await action(job.orderId).catch(() => ({ ok: false, data: {} as Record<string, unknown> }));
    if (!ok) setError(errorOf(data, t("ทำรายการไม่สำเร็จ กรุณาลองใหม่")));
    setBusyId(null);
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-cream py-6 font-body text-ink">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4">
        <PageHeader title={t("งานจัดส่ง")} sub={t("{n} รายการ", { n: jobs?.length ?? 0 })} backHref="/admin/order" backLabel={t("กลับหลังร้าน")} />
        <BroadcastBanner state={broadcast} active={shipping.length > 0} />
        {error && (
          <p role="alert" className="m-0 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        {jobs === null ? (
          <SkeletonRegion className="flex flex-col gap-3">
            <Skeleton className="h-44 rounded-[24px]" />
            <Skeleton className="h-44 rounded-[24px]" />
          </SkeletonRegion>
        ) : jobs.length === 0 ? (
          <p className="m-0 rounded-[24px] border-[1.5px] border-dashed border-line-strong px-6 py-12 text-center text-muted">
            {t("ยังไม่มีออเดอร์ที่ต้องจัดส่ง")}
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {jobs.map((job) => (
              <JobCard
                key={job.orderId}
                job={job}
                busy={busyId === job.orderId}
                onStart={() => act(job, startDelivery)}
                onDone={() => setConfirmDone(job)}
              />
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={confirmDone !== null}
        onClose={() => setConfirmDone(null)}
        title={t("ยืนยันส่งสำเร็จ?")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDone(null)}>
              {t("ยังไม่ถึง")}
            </Button>
            <Button
              onClick={() => {
                const job = confirmDone;
                setConfirmDone(null);
                if (job) void act(job, completeDelivery);
              }}
            >
              {t("ส่งสำเร็จ")}
            </Button>
          </>
        }
      >
        <p className="m-0">
          {t("คำสั่งซื้อ #{code} จะเปลี่ยนเป็น \"จัดส่งสำเร็จ\" และหยุดส่งตำแหน่ง", { code: confirmDone?.ordCode ?? "" })}
        </p>
      </Dialog>
    </div>
  );
}

function JobCard({ job, busy, onStart, onDone }: { job: Delivery; busy: boolean; onStart: () => void; onDone: () => void }) {
  const shipping = job.orderStatus === SHIPPING;
  const navigateUrl = job.destination
    ? `https://www.google.com/maps/dir/?api=1&destination=${job.destination.lat},${job.destination.lng}`
    : null;
  const minutes = etaMinutes(job.etaSeconds);

  return (
    <li className="flex flex-col gap-3 rounded-[24px] border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-xs text-muted">#{job.ordCode}</p>
          <p className="m-0 font-semibold break-words">{job.receiverName ?? "–"}</p>
          <p className="m-0 text-sm break-words text-body">{job.receiverAddress ?? "–"}</p>
        </div>
        <StatusChip tone={shipping ? "warning" : "neutral"} live={shipping}>
          {shipping ? t("กำลังส่ง") : t("พร้อมส่ง")}
        </StatusChip>
      </div>

      {shipping && (
        <>
          <div className="h-[220px] overflow-hidden rounded-2xl border border-line">
            <DeliveryMap origin={job.origin} destination={job.destination} rider={job.rider} route={job.route} />
          </div>
          <p className="m-0 text-sm text-muted">
            {t("เหลือ {distance}", { distance: formatDistance(job.remainingMeters) })}
            {minutes !== null && ` · ${t("ประมาณ {n} นาที", { n: minutes })}`}
          </p>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        {shipping ? (
          <>
            <Button onClick={onDone} loading={busy}>
              {t("ส่งสำเร็จ")}
            </Button>
            {navigateUrl && (
              <ButtonLink href={navigateUrl} variant="secondary">
                {t("เปิดนำทาง")}
              </ButtonLink>
            )}
          </>
        ) : (
          <Button onClick={onStart} loading={busy}>
            {t("เริ่มจัดส่ง")}
          </Button>
        )}
      </div>
      {!job.destination && <p className="m-0 text-xs text-muted">{t("ออเดอร์นี้ไม่มีหมุดปลายทาง — ดูที่อยู่ด้านบน")}</p>}
    </li>
  );
}

function BroadcastBanner({ state, active }: { state: BroadcastState; active: boolean }) {
  if (!active) return null;
  const text =
    state.status === "denied"
      ? t("เปิดตำแหน่ง (GPS) ไม่ได้ — อนุญาตตำแหน่งให้เบราว์เซอร์ แล้วรีเฟรชหน้านี้")
      : state.status === "sending"
        ? t("กำลังส่งตำแหน่งให้ลูกค้า · เปิดหน้านี้ค้างไว้ระหว่างส่ง")
        : t("กำลังหาตำแหน่ง GPS…");
  return (
    <p
      role="status"
      className={
        state.status === "denied"
          ? "m-0 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger"
          : "m-0 rounded-2xl bg-success-soft px-4 py-3 text-sm text-success-ink"
      }
    >
      {text}
    </p>
  );
}
