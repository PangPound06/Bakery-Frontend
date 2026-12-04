"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ButtonLink, StatusChip, type ChipTone } from "@/components/ds";
import NavIcon from "@/components/layout/NavIcon";
import { authHeaders, getToken } from "@/lib/auth";
import { DINE_KEYS, formatBaht, formatClock, type Round } from "@/lib/dineIn";
import { receiveSummary } from "@/lib/receive";
import { useStoredValue } from "@/lib/useOrderMode";
import OrderStepper from "./OrderStepper";

/** ข้อมูลออเดอร์ออนไลน์ที่การ์ดใช้ (ส่วนหนึ่งของ Order ในหน้ารายการสั่งซื้อ) */
export interface ActiveOrder {
  id: number;
  ordCode: string;
  total: number;
  orderStatus: string;
  fulfillment?: string | null;
  receiveAt?: string | null;
  receiverAddress?: string;
}

/** สถานะที่ยังไม่จบ — แสดงในแท็บ "กำลังดำเนินการ" */
export const ACTIVE_STATUSES = ["pending", "confirmed", "preparing", "shipping", "cancel_requested"];
export const isActiveOrder = (o: { orderStatus: string }) => ACTIVE_STATUSES.includes(o.orderStatus);

const STEP_OF: Record<string, number> = { pending: 0, confirmed: 1, preparing: 1, shipping: 2, delivered: 4 };

const stepsFor = (fulfillment?: string | null) =>
  fulfillment === "pickup"
    ? ["รับออเดอร์", "กำลังเตรียม", "พร้อมรับ", "รับแล้ว"]
    : ["รับออเดอร์", "กำลังเตรียม", "กำลังจัดส่ง", "จัดส่งแล้ว"];

const chipOf = (o: ActiveOrder): { text: string; tone: ChipTone; live?: boolean } => {
  switch (o.orderStatus) {
    case "pending":
      return { text: "รอร้านยืนยัน", tone: "warning", live: true };
    case "confirmed":
      return { text: "ยืนยันแล้ว", tone: "info" };
    case "preparing":
      return { text: "กำลังเตรียม", tone: "warning", live: true };
    case "shipping":
      return o.fulfillment === "pickup"
        ? { text: "พร้อมให้มารับ", tone: "success" }
        : { text: "กำลังจัดส่ง", tone: "info", live: true };
    case "cancel_requested":
      return { text: "รอร้านพิจารณาคำขอยกเลิก", tone: "neutral" };
    default:
      return { text: o.orderStatus, tone: "neutral" };
  }
};

interface Props {
  orders: ActiveOrder[];
  /** ปุ่มของแต่ละออเดอร์ (ดูรายละเอียด / ยกเลิก) — logic อยู่ที่หน้ารายการสั่งซื้อเหมือนเดิม */
  actions: (order: ActiveOrder) => ReactNode;
}

/**
 * แท็บ "กำลังดำเนินการ" — ออเดอร์ออนไลน์ที่ยังไม่จบ พร้อมขั้นตอนย่อย และมื้อทานที่ร้านที่ยังไม่จ่าย
 * แสดงผลอย่างเดียว ไม่เปลี่ยนสถานะใด ๆ
 */
export default function ActiveOrders({ orders, actions }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <SectionLabel icon="cart">สั่งออนไลน์</SectionLabel>
      {orders.length === 0 ? (
        <p className="m-0 rounded-[22px] border-[1.5px] border-dashed border-line-strong px-5 py-8 text-center text-muted">
          ไม่มีออเดอร์ที่กำลังดำเนินการ
          <br />
          <Link href="/menu" className="mt-2 inline-block font-semibold text-ink underline-offset-4 hover:underline">
            เลือกเมนู
          </Link>
        </p>
      ) : (
        orders.map((o) => <OnlineCard key={o.id} order={o} actions={actions(o)} />)
      )}
      <DineInSummary />
    </div>
  );
}

function SectionLabel({ icon, children }: { icon: "cart" | "table"; children: ReactNode }) {
  return (
    <p className="m-0 -mb-1.5 flex items-center gap-1.5 text-[13px] font-bold text-subtle">
      <NavIcon name={icon} size={16} />
      {children}
    </p>
  );
}

function OnlineCard({ order, actions }: { order: ActiveOrder; actions: ReactNode }) {
  const chip = chipOf(order);
  const pickup = order.fulfillment === "pickup";
  return (
    <section className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-4 sm:p-5" aria-label={`ออเดอร์ ${order.ordCode}`}>
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="m-0 text-xs text-muted">ออเดอร์ {order.ordCode}</p>
          <p className="m-0 text-[17px] font-bold">
            {pickup ? "มารับที่ร้าน" : "จัดส่งถึงบ้าน"} · {formatBaht(order.total)}
          </p>
        </div>
        <StatusChip tone={chip.tone} live={chip.live}>
          {chip.text}
        </StatusChip>
      </div>
      {order.orderStatus !== "cancel_requested" && (
        <OrderStepper label="ขั้นตอนออเดอร์" labels={stepsFor(order.fulfillment)} now={STEP_OF[order.orderStatus] ?? 0} />
      )}
      <div className="flex items-center gap-2.5 rounded-2xl bg-cream p-3">
        <NavIcon name={pickup ? "store" : "pin"} size={20} className="flex-none text-subtle" />
        <div className="min-w-0 text-[13px] leading-relaxed text-body">
          {receiveSummary(order)}
          {!pickup && order.receiverAddress && <span className="block truncate">{order.receiverAddress}</span>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </section>
  );
}

const ROUND_STEPS = ["รอเตรียม", "กำลังทำ", "พร้อมเสิร์ฟ", "เสิร์ฟแล้ว"];
const ROUND_STEP_OF: Record<string, number> = { pending: 0, preparing: 1, ready: 2, completed: 4 };
/** รอบที่แสดงในการ์ด (ล่าสุดก่อน) */
const SHOWN_ROUNDS = 2;
const POLL_MS = 10_000;

/** มื้อทานที่ร้านที่ยังไม่จ่าย (GET /api/dinein/my-orders) — ไม่มีก็ไม่แสดงอะไร */
function DineInSummary() {
  const [rounds, setRounds] = useState<Round[]>([]);
  const currentTable = useStoredValue(DINE_KEYS.table);
  const currentMode = useStoredValue(DINE_KEYS.mode);

  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    const load = () =>
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/dinein/my-orders`, { headers: authHeaders() })
        .then((r) => (r.ok ? r.json() : []))
        .then((data: unknown) => {
          if (cancelled || !Array.isArray(data)) return;
          const list = (data as Round[])
            .filter((r) => r.orderStatus !== "cancelled" && r.tableNo)
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
          setRounds(list);
        })
        .catch(() => {
          /* โหลดไม่ได้ — ไม่แสดงการ์ดทานที่ร้าน */
        });
    void load();
    const timer = window.setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  if (rounds.length === 0) return null;
  const table = rounds[0].tableNo ?? "";
  const buffet = rounds[0].dineType === "buffet";
  const atThisTable = currentMode === "dinein" && currentTable === table;
  const allServed = rounds.every((r) => r.orderStatus === "completed");

  return (
    <>
      <SectionLabel icon="table">ทานที่ร้าน</SectionLabel>
      <section className="flex flex-col gap-3.5 rounded-[24px] bg-ink p-4 text-cream sm:p-5" aria-label={`ทานที่ร้าน โต๊ะ ${table}`}>
        <div className="flex items-center gap-3">
          <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-ink-line text-apricot">
            <NavIcon name="table" size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="m-0 text-xs text-mist">
              {buffet ? "บุฟเฟต์" : "A la carte"} · {allServed ? "เสิร์ฟครบแล้ว เช็กบิลได้" : "ครัวกำลังทำ"}
            </p>
            <p className="m-0 text-[17px] font-bold">
              โต๊ะ {table} · {rounds.length} รอบ
            </p>
          </div>
          <ButtonLink href={atThisTable ? "/dine-in" : "/order-mode"} variant="primaryOnDark" size="sm" className="flex-none">
            ไปที่โต๊ะ
          </ButtonLink>
        </div>
        {rounds
          .map((r, i) => ({ r, n: i + 1 }))
          .reverse()
          .slice(0, SHOWN_ROUNDS)
          .map(({ r, n }) => (
            <div key={r.id} className="flex flex-col gap-3.5 rounded-[18px] bg-ink-soft p-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                <span className="font-bold">
                  รอบที่ {n} <span className="text-xs font-normal text-mist">· {formatClock(r.createdAt)}</span>
                </span>
                <span className="min-w-0 text-xs text-mist">
                  {r.items.map((it) => `${it.productName} × ${it.quantity}`).join(" · ")}
                </span>
              </div>
              <OrderStepper label={`ขั้นตอนรอบที่ ${n}`} labels={ROUND_STEPS} now={ROUND_STEP_OF[r.orderStatus] ?? 0} tone="dark" />
            </div>
          ))}
        {atThisTable && (
          <Link
            href="/dine-in/bill"
            className="flex min-h-11 items-center justify-center gap-1 text-[13px] font-semibold text-apricot hover:text-apricot-hover"
          >
            ดูทุกรอบและเช็กบิล <NavIcon name="chev" size={16} />
          </Link>
        )}
      </section>
    </>
  );
}
