"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, ChoiceCard, cx, QuantityStepper, Skeleton, SkeletonRegion, SkeletonScreen } from "@/components/ds";
import PageHeader from "@/components/layout/PageHeader";
import { readQueryParam } from "@/lib/queryParam";
import { authHeaders, getToken } from "@/lib/auth";
import {
  BUFFET_MINUTES,
  BUFFET_PRICE_PER_PERSON,
  DINE_KEYS,
  formatBaht,
  MAX_BUFFET_PAX,
  parseDineType,
  parsePax,
  saveDineSelection,
  switchToOnline,
  TABLE_GROUPS,
  tableCapacity,
  type DineType,
  type Round,
} from "@/lib/dineIn";
import { useActiveBranches, type StoreBranch } from "@/lib/branches";
import { t, dateLocale } from "@/lib/i18n";
import { rememberOrderChoice } from "@/lib/orderChoice";
import { HomeSkeleton, MenuSkeleton, PageHeaderSkeleton } from "@/components/skeletons";
import { DESKTOP_QUERY, useMediaQuery } from "@/lib/useMediaQuery";
import { menuHrefNow } from "@/lib/menuHref";

/** มื้อที่ยังไม่จ่ายของลูกค้า (จาก GET /api/dinein/my-orders) — ต้องกลับโต๊ะเดิม ห้ามเปิดโต๊ะใหม่ */
interface OpenMeal {
  branchId: number;
  branchName: string;
  tableNo: string;
  dineType: DineType;
}

type Step = "mode" | "dine";

/**
 * ทางลัดจากหน้าแรก: /order-mode?step=dine เปิดหน้าเลือกโต๊ะเลย · ?step=online ตั้งเป็นสั่งกลับบ้านแล้วไปต่อ (afterChoiceHref)
 * (ทั้งสองทางยังเช็กมื้อที่ยังไม่จ่ายก่อนเสมอ — มีมื้อค้าง = ต้องกลับโต๊ะเดิม)
 */
const readStepParam = () => readQueryParam("step");
/** สีปุ่มโต๊ะตามจำนวนที่นั่ง — ชุดเดียวกับหน้าจองโต๊ะ (2 = เหลืองอ่อน · 4 = ส้มอ่อน · 8 = ชมพูอ่อน) */
const TABLE_TONE: Record<number, string> = {
  2: "bg-new-soft",
  4: "bg-warn-soft",
  8: "bg-danger-soft",
};

/** มาจากหน้าเข้าสู่ระบบโดยตรง (/order-mode?from=login) — ไม่มีหน้าก่อนหน้าให้ย้อนกลับ */
const readFromLogin = () => readQueryParam("from") === "login";
/** ยังไม่เข้าสู่ระบบ = ไม่มีมื้อค้างให้เช็ก */
const readIsGuest = () => !getToken();

/**
 * เลือกแบบการสั่งเสร็จแล้วไปไหน: จอคอม หรือเพิ่งเข้าสู่ระบบ → หน้าแรกเสมอ · มือถือ/iPad → หน้าเมนู
 * (จอคอมเลือกเมนูจากหมวดบนหน้าแรก — BUSINESS_RULES.md ข้อ 7)
 */
const afterChoiceHref = (fromLogin: boolean) => (fromLogin ? "/" : menuHrefNow());

/** key ใน history.state ของรายการ "ขั้นเลือกโต๊ะ" ที่ pushState เพิ่มไว้ */
const DINE_STEP_STATE = "orderModeDineStep";
const isDineHistoryEntry = () => window.history.state?.[DINE_STEP_STATE] === true;
const subscribeNothing = () => () => {};

/**
 * เลือกว่าจะสั่งกลับบ้าน หรือทานที่ร้าน (เลือกสาขา → โต๊ะ → ประเภท → จำนวนคน)
 *
 * ทุกช่องเป็นปุ่มให้เลือก ไม่มีช่องพิมพ์ — เลือกครบแล้วปุ่มเริ่มสั่งถึงจะกดได้
 * ถ้ามีมื้อที่ยังไม่จ่ายค้างอยู่ ให้กลับโต๊ะเดิมเท่านั้น (backend ผูกบิลกับโต๊ะนั้น)
 */
export default function OrderModePage() {
  const router = useRouter();
  // ค่าจากลิงก์อ่านผ่าน useSyncExternalStore — ตอน hydrate ได้ค่าเดียวกับ server ("") แล้วค่อยเปลี่ยน
  const stepParam = useSyncExternalStore(subscribeNothing, readStepParam, () => "");
  const [chosenStep, setStep] = useState<Step | null>(null);
  const step: Step = chosenStep ?? (stepParam === "dine" ? "dine" : "mode");
  const fromLogin = useSyncExternalStore(subscribeNothing, readFromLogin, () => false);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);

  // ขั้นเลือกโต๊ะที่เปิดจากการ์ด "ทานที่ร้าน" ในหน้านี้ เพิ่มเป็นรายการในประวัติเบราว์เซอร์ด้วย
  // ปุ่มย้อนกลับของมือถือ / ปัดขอบจอ จึงกลับมาขั้นเลือกแบบการสั่ง เหมือนปุ่ม < บนหน้าเว็บ
  useEffect(() => {
    const onPop = () => setStep(isDineHistoryEntry() ? "dine" : "mode");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const openDineStep = () => {
    window.history.pushState({ [DINE_STEP_STATE]: true }, "");
    setStep("dine");
  };

  /** กลับไปขั้นเลือกแบบการสั่ง — ถ้าเข้ามาด้วย openDineStep ให้ย้อนประวัติ (popstate จะเปลี่ยนขั้นให้) */
  const backToModeStep = () => {
    if (isDineHistoryEntry()) window.history.back();
    else setStep("mode");
  };
  const [openMeal, setOpenMeal] = useState<OpenMeal | null>(null);
  // รู้แล้วหรือยังว่ามีมื้อค้างไหม — ยังไม่รู้ให้แสดงโครงหน้า ไม่ให้หน้าเลือกโต๊ะแวบก่อนการ์ดมื้อค้าง
  const isGuest = useSyncExternalStore(subscribeNothing, readIsGuest, () => false);
  const [mealChecked, setMealChecked] = useState(false);
  const branches = useActiveBranches();
  const [pickedBranch, setPickedBranch] = useState<StoreBranch | null>(null);
  // มีสาขาเดียวไม่ต้องให้เลือก
  const branch = pickedBranch ?? (branches?.length === 1 ? branches[0] : null);
  const [table, setTable] = useState<number | null>(null);
  const [dineType, setDineType] = useState<DineType | null>(null);
  const [pax, setPax] = useState(1);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const wantOnline = readStepParam() === "online";
    const leaveAsOnline = () => {
      rememberOrderChoice("online");
      switchToOnline();
      router.replace(afterChoiceHref(readFromLogin()));
    };
    if (!getToken()) {
      if (wantOnline) leaveAsOnline();
      return;
    }
    let cancelled = false;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/dinein/my-orders`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : []))
      .then((data: unknown) => {
        if (cancelled) return;
        const open = (Array.isArray(data) ? (data as Partial<Round>[]) : []).find(
          (o) => o.orderStatus !== "cancelled" && o.tableNo && o.branchId,
        );
        if (open?.tableNo && open.branchId)
          setOpenMeal({
            branchId: open.branchId,
            branchName: open.branchName ?? "",
            tableNo: open.tableNo,
            dineType: parseDineType(open.dineType),
          });
        else if (wantOnline) leaveAsOnline();
      })
      .catch(() => {
        /* เช็กไม่ได้ก็เลือกโหมดตามปกติ — backend กันเปิดบิลซ้อนอยู่แล้ว */
        if (!cancelled && wantOnline) leaveAsOnline();
      })
      .finally(() => {
        if (!cancelled) setMealChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const capacity = table ? Math.min(tableCapacity(table), MAX_BUFFET_PAX) : 1;
  const ready = branch !== null && table !== null && dineType !== null;

  const pickTable = (n: number) => {
    setTable(n);
    setPax((p) => Math.min(p, Math.min(tableCapacity(n), MAX_BUFFET_PAX)));
  };

  const goOnline = () => {
    setLeaving(true);
    rememberOrderChoice("online");
    switchToOnline();
    router.push(afterChoiceHref(fromLogin));
  };

  const startDineIn = () => {
    if (branch === null || table === null || dineType === null) return;
    setLeaving(true);
    rememberOrderChoice("dine");
    saveDineSelection({
      branchId: branch.id,
      branchName: branch.name,
      tableNo: String(table),
      dineType,
      pax: dineType === "buffet" ? pax : 1,
    });
    router.push(afterChoiceHref(fromLogin));
  };

  const resumeMeal = (meal: OpenMeal) => {
    setLeaving(true);
    rememberOrderChoice("dine");
    saveDineSelection({ ...meal, pax: parsePax(localStorage.getItem(DINE_KEYS.pax)) });
    router.push(afterChoiceHref(fromLogin));
  };

  // ทางลัด "สั่งกลับบ้าน" (?step=online): ระหว่างเช็กมื้อค้างให้แสดงโครงหน้าปลายทางเลย (จอคอม = หน้าแรก · จอเล็ก = เมนู)
  // ไม่โชว์หน้าเลือกแบบแวบหนึ่ง · มีมื้อค้าง → ค่อยแสดงหน้านี้พร้อมปุ่มกลับโต๊ะ
  if (stepParam === "online" && !openMeal) return isDesktop ? <HomeSkeleton /> : <MenuSkeleton />;
  if (!isGuest && !mealChecked) return <OrderModeSkeleton />;

  return (
    <div className="min-h-screen bg-cream px-4 py-10 font-body text-ink sm:py-16">
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-6">
        <PageHeader
          title={step === "mode" ? t("วันนี้สั่งแบบไหนดี") : t("ทานที่ร้าน")}
          sub={step === "mode" ? t("เลือกได้ทุกเมื่อ เปลี่ยนภายหลังได้จากหน้านี้") : t("เลือกสาขา โต๊ะ แบบการทาน และจำนวนคน แล้วเริ่มสั่งได้เลย")}
          // เพิ่งเข้าสู่ระบบ: หน้านี้คือหน้าแรกของการใช้งาน ไม่มีที่ให้ย้อนกลับ
          backHref={fromLogin && step === "mode" ? undefined : "/"}
          // เข้าขั้นเลือกโต๊ะจากการ์ด "ทานที่ร้าน" ในหน้านี้ → ย้อนกลับไปขั้นเลือกแบบการสั่ง (ไม่ใช่ออกจากหน้า)
          onBack={chosenStep === "dine" ? backToModeStep : undefined}
          backLabel={chosenStep === "dine" ? t("กลับไปเลือกแบบการสั่ง") : t("กลับหน้าแรก")}
        />

        {openMeal ? (
          <section className="flex flex-col gap-4 rounded-[28px] border border-line bg-white p-6 sm:p-7" aria-label={t("มื้อที่ยังไม่ชำระ")}>
            <p className="m-0 font-display text-2xl font-bold">{t("โต๊ะ")} {openMeal.tableNo} {t("ยังไม่ได้เช็กบิล")}</p>
            <p className="m-0 text-subtle">
              {openMeal.branchName && `${openMeal.branchName} · `}
              {openMeal.dineType === "buffet" ? t("บุฟเฟต์") : "A la carte"} {t("· ชำระเงินมื้อนี้ก่อนจึงจะเปิดโต๊ะใหม่หรือสั่งกลับบ้านได้")}
            </p>
            <Button size="lg" block loading={leaving} onClick={() => resumeMeal(openMeal)}>
              {t("กลับไปที่โต๊ะ")} {openMeal.tableNo}
            </Button>
          </section>
        ) : step === "mode" ? (
          <div className="flex flex-col gap-3" role="list">
            <ModeCard
              title={t("สั่งกลับบ้าน / จัดส่ง")}
              description={t("สั่งออนไลน์ จ่ายเงินแล้วรอรับหรือรอส่งถึงบ้าน")}
              onClick={goOnline}
              disabled={leaving}
            />
            <ModeCard
              title={t("ทานที่ร้าน")}
              description={t("นั่งอยู่ที่ร้าน สั่งจากโต๊ะได้หลายรอบ จ่ายทีเดียวตอนเช็กบิล")}
              onClick={openDineStep}
              disabled={leaving}
            />
            <ModeCard
              title={t("จองโต๊ะล่วงหน้า")}
              description={t("เลือกวัน เวลา และจำนวนคน")}
              href="/reservation"
            />
          </div>
        ) : (
          <>
            <section className="flex flex-col gap-3 rounded-[28px] border border-line bg-white p-5 sm:p-6" aria-labelledby="pick-branch">
              <h2 id="pick-branch" className="m-0 text-lg font-bold">
                {t("1. สาขาที่นั่งอยู่")}
              </h2>
              {branches === null ? (
                <SkeletonRegion className="flex flex-col gap-2">
                  <Skeleton className="h-16 rounded-2xl" />
                  <Skeleton className="h-16 rounded-2xl" />
                </SkeletonRegion>
              ) : branches.length === 0 ? (
                <p className="m-0 text-sm text-error">{t("ยังไม่มีสาขาที่เปิดให้ทานที่ร้าน กรุณาแจ้งพนักงาน")}</p>
              ) : (
                <div role="radiogroup" aria-labelledby="pick-branch" className="flex flex-col gap-2">
                  {branches.map((b) => (
                    <ChoiceCard
                      key={b.id}
                      checked={branch?.id === b.id}
                      onSelect={() => setPickedBranch(b)}
                      title={b.name}
                      description={b.address || undefined}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-4 rounded-[28px] border border-line bg-white p-5 sm:p-6" aria-labelledby="pick-table">
              <h2 id="pick-table" className="m-0 text-lg font-bold">
                {t("2. โต๊ะของคุณ")}
              </h2>
              <p className="m-0 -mt-2 text-sm text-muted">{t("ดูเลขโต๊ะได้จากป้ายบนโต๊ะ")}</p>
              {TABLE_GROUPS.map((group) => (
                <div key={group.seats} className="flex flex-col gap-2">
                  <p className="m-0 text-[13px] font-semibold text-muted">{t("โต๊ะ")} {group.seats} {t("ที่นั่ง")}</p>
                  <div role="radiogroup" aria-label={t("โต๊ะ {seats} ที่นั่ง", { seats: group.seats })} className="grid grid-cols-5 gap-2">
                    {group.tables.map((n) => {
                      const on = table === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          aria-label={t("โต๊ะ {n}", { n: n })}
                          onClick={() => pickTable(n)}
                          className={cx(
                            "h-12 rounded-2xl border-2 text-base font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick",
                            on ? "border-brick bg-brick text-white" : cx("border-transparent text-ink hover:border-line-strong", TABLE_TONE[group.seats]),
                          )}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>

            <section className="flex flex-col gap-3 rounded-[28px] border border-line bg-white p-5 sm:p-6" aria-labelledby="pick-type">
              <h2 id="pick-type" className="m-0 text-lg font-bold">
                {t("3. แบบการทาน")}
              </h2>
              <div role="radiogroup" aria-labelledby="pick-type" className="flex flex-col gap-2">
                <ChoiceCard
                  checked={dineType === "alacarte"}
                  onSelect={() => setDineType("alacarte")}
                  title="A la carte"
                  description={t("สั่งตามเมนู จ่ายตามที่สั่งจริง")}
                />
                <ChoiceCard
                  checked={dineType === "buffet"}
                  onSelect={() => setDineType("buffet")}
                  title={t("บุฟเฟต์")}
                  description={t("สั่งได้ไม่อั้น {BUFFET_MINUTES} นาที นับจากรอบแรก", { BUFFET_MINUTES: BUFFET_MINUTES })}
                  trailing={t("{v0} ฿/คน", { v0: BUFFET_PRICE_PER_PERSON.toLocaleString("th-TH") })}
                />
              </div>

              {dineType === "buffet" && (
                <div className="flex flex-col gap-3 rounded-2xl bg-sand px-4 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <span>
                      <span className="block font-semibold">{t("จำนวนคน")}</span>
                      <span className="block text-[13px] text-muted">
                        {table ? t("โต๊ะ {table} นั่งได้ {capacity} คน", { table: table, capacity: capacity }) : t("เลือกโต๊ะก่อน")}
                      </span>
                    </span>
                    <QuantityStepper
                      label={t("จำนวนคน")}
                      value={pax}
                      onDecrease={() => setPax((p) => Math.max(1, p - 1))}
                      onIncrease={() => setPax((p) => Math.min(capacity, p + 1))}
                      decreaseDisabled={pax <= 1}
                      increaseDisabled={pax >= capacity}
                    />
                  </div>
                  <div className="flex items-baseline justify-between border-t border-line-strong pt-3">
                    <span className="text-muted">
                      {BUFFET_PRICE_PER_PERSON.toLocaleString(dateLocale())} {t("฿ ×")} {pax} {t("คน")}
                    </span>
                    <span className="text-xl font-bold">{formatBaht(BUFFET_PRICE_PER_PERSON * pax)}</span>
                  </div>
                </div>
              )}
            </section>

            <div className="flex flex-col gap-2.5">
              <Button size="lg" block disabled={!ready} loading={leaving} onClick={startDineIn}>
                {!branch ? t("เลือกสาขาก่อน") : !table ? t("เลือกโต๊ะก่อน") : !dineType ? t("เลือกแบบการทานก่อน") : t("เริ่มสั่งอาหาร · โต๊ะ {table}", { table: table })}
              </Button>
              <Button variant="ghost" onClick={backToModeStep} disabled={leaving}>
                {t("← เปลี่ยนแบบการสั่ง")}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** โครงหน้าระหว่างเช็กมื้อค้าง — ใช้รูปเดียวกันทุกขั้น เพราะยังไม่รู้ว่าจะเป็นหน้าเลือกหรือการ์ดมื้อค้าง */
function OrderModeSkeleton() {
  return (
    <SkeletonScreen>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-6 px-4 py-10 sm:px-0 sm:py-16">
        <PageHeaderSkeleton />
        <div className="flex flex-col gap-3">
          <Skeleton className="h-28 rounded-[24px]" />
          <Skeleton className="h-28 rounded-[24px]" />
          <Skeleton className="h-28 rounded-[24px]" />
        </div>
      </div>
    </SkeletonScreen>
  );
}

interface ModeCardProps {
  title: string;
  description: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}

/** การ์ดเลือกแบบการสั่ง — ทั้งใบกดได้ */
function ModeCard({ title, description, onClick, href, disabled }: ModeCardProps) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl font-bold">{title}</span>
        <span className="mt-1 block text-[15px] text-subtle">{description}</span>
      </span>
      <span aria-hidden="true" className="flex size-10 flex-none items-center justify-center rounded-full bg-sand text-brick transition-colors group-hover:bg-brick group-hover:text-white">
        →
      </span>
    </>
  );
  const style =
    "group flex w-full items-center gap-4 rounded-[24px] border-2 border-line bg-white p-5 text-left transition-colors hover:border-brick focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brick disabled:cursor-not-allowed disabled:opacity-60 sm:p-6";
  return (
    <div role="listitem">
      {href ? (
        <Link href={href} onClick={onClick} className={style}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onClick} disabled={disabled} className={style}>
          {body}
        </button>
      )}
    </div>
  );
}
