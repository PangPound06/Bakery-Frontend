"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import BranchFilter from "@/components/admin/branch/BranchFilter";
import { branchNameOf, useBranchScope, type BranchValue } from "@/components/admin/branch/useBranchScope";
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
import { needsAstar, useAstar, type AstarState } from "@/lib/delivery/useAstar";
import { useRoadRoute } from "@/lib/delivery/useRoadRoute";
import { useRiderBroadcast, type BroadcastState } from "@/lib/delivery/useRiderBroadcast";
import { useRequireAdmin } from "@/lib/useRequireAdmin";

const DeliveryMap = dynamic(() => import("@/components/delivery/DeliveryMap"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-amber-100" />,
});

/** รายการงานโหลดใหม่ทุกเท่านี้ (มีออเดอร์ใหม่พร้อมส่ง) */
const JOBS_POLL_MS = 30_000;

type Action = typeof startDelivery;

/**
 * งานจัดส่ง (ไรเดอร์ = บัญชีแอดมิน เปิดบนมือถือ) — BUSINESS_RULES.md ข้อ 11
 * เริ่มจัดส่ง → มือถือส่งตำแหน่งให้ลูกค้าเห็นบนแผนที่ → ส่งสำเร็จ
 * หน้าหลังร้าน: ชุดสีเดิม (amber) และภาษาไทยเสมอ (BUSINESS_RULES.md ข้อ 7)
 */
export default function AdminDeliveryPage() {
  useRequireAdmin();
  const [jobs, setJobs] = useState<Delivery[] | null>(null);
  const branchScope = useBranchScope();
  const [branch, setBranch] = useState<BranchValue>("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  /** เพิ่มค่าเพื่อโหลดรายการใหม่ทันที (ปุ่มรีเฟรช / หลังเริ่มส่ง / ส่งสำเร็จ) */
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { ok, data } = await fetchJobs(branch).catch(() => ({ ok: false, data: {} as Record<string, unknown> }));
      if (ok && !cancelled) setJobs((data.jobs as Delivery[]) ?? []);
    };
    void load();
    const timer = setInterval(() => void load(), JOBS_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [reloadKey, branch]);

  const reload = () => setReloadKey((k) => k + 1);
  const shipping = (jobs ?? []).filter((j) => j.orderStatus === SHIPPING);
  const broadcast = useRiderBroadcast(shipping.map((j) => j.orderId));

  const astar = useAstar(reload);

  const run = async (job: Delivery, action: Action) => {
    setBusyId(job.orderId);
    const { ok, data } = await action(job.orderId).catch(() => ({ ok: false, data: {} as Record<string, unknown> }));
    setBusyId(null);
    if (!ok) void Swal.fire({ icon: "error", title: "ทำรายการไม่สำเร็จ", text: errorOf(data, "กรุณาลองใหม่") });
    reload();
    return ok ? (data.delivery as Delivery) : null;
  };

  /** เริ่มส่งแล้วหา A* ในเครื่องนี้ต่อ ถ้า server หาเองไม่ได้ */
  const start = async (job: Delivery) => {
    const started = await run(job, startDelivery);
    if (started) void astar.compute(started);
  };

  const confirmDelivered = async (job: Delivery) => {
    const result = await Swal.fire({
      icon: "question",
      title: "ยืนยันส่งสำเร็จ?",
      text: `คำสั่งซื้อ #${job.ordCode} จะเปลี่ยนเป็น "จัดส่งสำเร็จ" และหยุดส่งตำแหน่ง`,
      showCancelButton: true,
      confirmButtonColor: "#16a34a",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "ส่งสำเร็จ",
      cancelButtonText: "ยังไม่ถึง",
    });
    if (result.isConfirmed) void run(job, completeDelivery);
  };

  return (
    <div className="min-h-screen bg-amber-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-amber-800 flex items-center gap-3">
              <span className="text-4xl">🛵</span> Delivery (Rider)
            </h1>
            <p className="text-amber-600 mt-1">งานจัดส่งทั้งหมด {jobs?.length ?? 0} รายการ</p>
          </div>
          <button
            onClick={reload}
            className="flex items-center gap-2 self-start px-4 py-2 bg-amber-500 text-white rounded-xl hover:bg-amber-600 transition-colors md:self-auto"
          >
            <RefreshIcon />
            รีเฟรช
          </button>
        </div>

        <BranchFilter scope={branchScope} value={branch} onChange={setBranch} />
        <BroadcastBanner state={broadcast} active={shipping.length > 0} />

        {jobs === null ? (
          <div className="flex flex-col gap-4" role="status" aria-busy="true">
            <span className="sr-only">กำลังโหลด…</span>
            {[0, 1].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-white shadow-md animate-pulse" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-md px-6 py-14 text-center text-gray-500">
            <div className="text-5xl mb-3">📦</div>
            ยังไม่มีออเดอร์ที่ต้องจัดส่ง
          </div>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {jobs.map((job) => (
              <JobCard
                key={job.orderId}
                job={job}
                busy={busyId === job.orderId}
                astar={astar.stateOf(job.orderId)}
                onAstar={() => astar.compute(job)}
                onStart={() => start(job)}
                onDone={() => confirmDelivered(job)}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

interface JobCardProps {
  job: Delivery;
  busy: boolean;
  astar: AstarState;
  onAstar: () => void;
  onStart: () => void;
  onDone: () => void;
}

function JobCard({ job, busy, astar, onAstar, onStart, onDone }: JobCardProps) {
  const shipping = job.orderStatus === SHIPPING;
  const navigateUrl = job.destination
    ? `https://www.google.com/maps/dir/?api=1&destination=${job.destination.lat},${job.destination.lng}`
    : null;
  const route = useRoadRoute(job);
  const minutes = etaMinutes(route.etaSeconds);

  return (
    <li className="flex flex-col gap-4 bg-white rounded-2xl shadow-md p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-sm font-semibold text-amber-700">#{job.ordCode}</p>
          <p className="m-0 text-lg font-bold text-gray-800 break-words">{job.receiverName ?? "–"}</p>
          <p className="m-0 text-sm text-gray-600 break-words">📍 {job.receiverAddress ?? "–"}</p>
          <p className="m-0 text-sm text-gray-600">🏪 {branchNameOf(job)}</p>
        </div>
        <span
          className={`flex-none px-3 py-1 rounded-full text-xs font-medium ${
            shipping ? "bg-orange-100 text-orange-700" : "bg-blue-100 text-blue-700"
          }`}
        >
          {shipping ? "🛵 กำลังส่ง" : "📦 พร้อมส่ง"}
        </span>
      </div>

      {shipping && (
        <>
          <div className="h-[240px] overflow-hidden rounded-xl border border-amber-200">
            <DeliveryMap origin={job.origin} destination={job.destination} rider={job.rider} route={route} />
          </div>
          {route.remainingMeters !== null && (
            <p className="m-0 text-sm text-gray-600">
              เหลือ {formatDistance(route.remainingMeters)}
              {minutes !== null && ` · ประมาณ ${minutes} นาที`}
            </p>
          )}
          <AstarStatus job={job} state={astar} onCompute={onAstar} />
        </>
      )}

      {!job.destination && (
        <p className="m-0 text-xs text-gray-500">ออเดอร์นี้ไม่มีหมุดปลายทาง (สั่งก่อนมีระบบปักหมุด) — ส่งตามที่อยู่ด้านบน</p>
      )}

      <div className="flex flex-wrap gap-2">
        {shipping ? (
          <>
            <button
              onClick={onDone}
              disabled={busy}
              className="px-5 py-2.5 bg-green-600 text-white font-medium rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              ✅ ส่งสำเร็จ
            </button>
            {navigateUrl && (
              <a
                href={navigateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 border-2 border-amber-500 text-amber-700 font-medium rounded-xl hover:bg-amber-50 transition-colors"
              >
                🧭 เปิดนำทาง
              </a>
            )}
          </>
        ) : (
          <button
            onClick={onStart}
            disabled={busy}
            className="px-5 py-2.5 bg-amber-500 text-white font-medium rounded-xl hover:bg-amber-600 transition-colors disabled:opacity-50"
          >
            {busy ? "กำลังวางเส้นทาง…" : "🛵 เริ่มจัดส่ง"}
          </button>
        )}
      </div>
    </li>
  );
}

/** ผล A* ของออเดอร์นี้ หรือปุ่มให้คำนวณในเครื่องนี้ */
function AstarStatus({ job, state, onCompute }: { job: Delivery; state: AstarState; onCompute: () => void }) {
  if (job.routeSource === "astar")
    return (
      <p className="m-0 text-xs text-gray-500">
        เส้นทาง A* {formatDistance(job.astarMeters)} · เปิดดู {(job.astarNodes ?? 0).toLocaleString()} จุด
      </p>
    );
  if (state === "working")
    return (
      <p role="status" className="m-0 text-xs text-gray-500 animate-pulse">
        กำลังโหลดข้อมูลถนนและคำนวณ A*… ส่งของต่อได้เลย
      </p>
    );
  if (!needsAstar(job)) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
      {state === "failed" && <span>คำนวณ A* ไม่สำเร็จ ใช้เส้นทาง OSRM แทน</span>}
      <button
        onClick={onCompute}
        className="min-h-11 rounded-lg border border-amber-300 px-3 font-medium text-amber-700 transition-colors hover:bg-amber-50"
      >
        {state === "failed" ? "ลองใหม่" : "คำนวณ A*"}
      </button>
    </div>
  );
}

function BroadcastBanner({ state, active }: { state: BroadcastState; active: boolean }) {
  if (!active) return null;
  const denied = state.status === "denied";
  const text = denied
    ? "เปิดตำแหน่ง (GPS) ไม่ได้ — อนุญาตตำแหน่งให้เบราว์เซอร์ แล้วรีเฟรชหน้านี้"
    : state.status === "sending"
      ? "กำลังส่งตำแหน่งให้ลูกค้า · เปิดหน้านี้ค้างไว้ระหว่างส่ง"
      : "กำลังหาตำแหน่ง GPS…";
  return (
    <p
      role="status"
      className={`m-0 mb-4 rounded-xl px-4 py-3 text-sm ${
        denied ? "bg-red-50 text-red-700 border border-red-200" : "bg-green-50 text-green-700 border border-green-200"
      }`}
    >
      {denied ? "⚠️ " : "📡 "}
      {text}
    </p>
  );
}

function RefreshIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
      />
    </svg>
  );
}
