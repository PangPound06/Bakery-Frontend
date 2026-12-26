"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, ChoiceCard, cx, Skeleton, SkeletonRegion, TextField } from "@/components/ds";
import PageHeader from "@/components/layout/PageHeader";
import { shippingFeeFor } from "@/components/cart/cartUtils";
import DeliveryBranchNote from "@/components/checkout/DeliveryBranchNote";
import CheckoutSteps from "@/components/checkout/CheckoutSteps";
import DeliveryPinPicker from "@/components/delivery/DeliveryPinPicker";
import PaymentPanel from "@/components/checkout/PaymentPanel";
import ReceiveTimePicker from "@/components/checkout/ReceiveTimePicker";
import { useAddressFromPin } from "@/components/checkout/useAddressFromPin";
import { authHeaders, getToken, removeToken } from "@/lib/auth";
import {
  ASAP,
  checkPhone,
  fetchDeliveryQuote,
  fetchReceiveOptions,
  fetchSummary,
  formatPhone,
  UnauthorizedError,
  type CheckoutSummary,
  type DeliveryQuote,
  type ReceiveOptions,
} from "@/lib/checkout";
import type { LatLng } from "@/lib/delivery";
import { formatBaht } from "@/lib/dineIn";
import { toActiveIntent, type ActiveIntent, type CheckoutMethod } from "@/lib/paymentIntent";
import type { Fulfillment } from "@/lib/receive";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useStoreStatus } from "@/lib/useStoreStatus";
import { t } from "@/lib/i18n";
import { CheckoutSkeleton } from "@/components/skeletons";
import ItemNoteText from "@/components/orders/ItemNoteText";

/**
 * หน้าชำระเงินออนไลน์ — ทุกอย่างจบในเว็บเรา ไม่ redirect ออกไปหา Stripe
 *
 * ═══ สองสถานะของหน้านี้ ═══
 * form   → เลือกวิธีรับ (จัดส่ง / มารับที่ร้าน) กรอกผู้รับ เลือกเวลารับ และวิธีจ่าย
 * paying → QR / ช่องกรอกบัตร / โอนแนบสลิป (PaymentPanel ชุดเดียวกับบิลทานในร้าน)
 *
 * ═══ ยอดเงินมาจากไหน ═══
 * GET /api/checkout/summary?fulfillment= — backend คิดราคาใหม่จาก tb_products (มารับที่ร้านไม่มีค่าส่ง)
 * ยอดที่เรียกเก็บจริงมาจาก POST /api/checkout/intent ซึ่งคิดใหม่อีกรอบ หน้านี้แค่แสดงผล
 *
 * ═══ ป้องกันพลาดก่อนเกิด ═══
 * เวลาและสาขาเป็นปุ่มให้เลือก ช่องเบอร์บอกผลทันที และปุ่มจ่ายบอกว่ายังขาดอะไร
 * server ตรวจทุกอย่างซ้ำ (ReceiveDetailsService) — ค่าจากหน้านี้ไม่ถูกเชื่อเลย
 */

/** โหลดเวลารับใหม่ทุก 5 นาที — ช่วงเวลาแรกๆ หมดไปตามเวลาจริง */
const OPTIONS_REFRESH_MS = 5 * 60_000;

const METHODS: { value: CheckoutMethod; title: string; description: string }[] = [
  { value: "promptpay", title: "QR พร้อมเพย์ · ยืนยันอัตโนมัติ", description: "สแกนจ่าย ระบบรู้เองเมื่อเงินเข้า ไม่ต้องแนบสลิป" },
  { value: "card", title: "บัตรเครดิต / เดบิต", description: "กรอกบัตรผ่าน Stripe" },
  { value: "transfer", title: "โอนพร้อมเพย์ · แนบสลิป", description: "โอนเข้าบัญชีร้าน แนบสลิป แล้วรอร้านตรวจยอด" },
];

const PAY_LABEL: Record<CheckoutMethod, string> = {
  promptpay: "สร้าง QR ชำระเงิน",
  card: "ชำระด้วยบัตร",
  transfer: "ไปโอนและแนบสลิป",
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <CheckoutInner />
    </Suspense>
  );
}

/** ระหว่างโหลดหน้าชำระเงิน — โครงร่างเดียวกับหน้าจริง */
function PageLoader() {
  return <CheckoutSkeleton />;
}

interface Recipient {
  name: string;
  /** ตัวเลขล้วน */
  phone: string;
  /** ลูกค้าพิมพ์อักขระที่ไม่ใช่ตัวเลขมาล่าสุด */
  phoneTypedOther: boolean;
  address: string;
  note: string;
}

function CheckoutInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { blockOnline, message: closedMessage, reopenAt } = useStoreStatus();

  const [fulfillment, setFulfillment] = useState<Fulfillment>("delivery");
  const [recipient, setRecipient] = useState<Recipient>({
    name: "",
    phone: "",
    phoneTypedOther: false,
    address: "",
    note: "",
  });
  const [pickedBranch, setPickedBranch] = useState<number | null>(null);
  /** หมุดปลายทาง (จัดส่ง) — ใช้กับระบบติดตามการจัดส่ง */
  const [deliveryPin, setDeliveryPin] = useState<LatLng | null>(null);
  /** ผลตรวจของหมุดไหน — หมุดเปลี่ยนแล้วผลเก่าไม่นับ */
  const [quoted, setQuoted] = useState<{ pin: LatLng; quote: DeliveryQuote } | null>(null);
  const addressFill = useAddressFromPin(recipient.address, (next) =>
    setRecipient((r) => ({ ...r, address: next(r.address) })),
  );
  const [pickedTime, setPickedTime] = useState<string | null>(null);
  const [method, setMethod] = useState<CheckoutMethod | null>(null);

  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [options, setOptions] = useState<ReceiveOptions | null>(null);
  const [intent, setIntent] = useState<ActiveIntent | null>(null);
  const [starting, setStarting] = useState(false);
  /** กันกดซ้ำก่อน React re-render — ถ้าหลุดจะได้ order สองใบ */
  const startingRef = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(searchParams.get("canceled") === "1" ? t("ยกเลิกการชำระเงินแล้ว สินค้ายังอยู่ในตะกร้า") : "");

  const toLogin = useCallback(() => {
    removeToken();
    router.replace("/login");
  }, [router]);

  // ─── ยอดจาก server (โหลดใหม่เมื่อเปลี่ยนวิธีรับ เพราะค่าส่งเปลี่ยน) ───
  const summaryRequest = useRef(0);
  const loadSummary = useCallback(
    async (how: Fulfillment) => {
      const requestId = ++summaryRequest.current;
      setSummaryLoading(true);
      try {
        const result = await fetchSummary(how);
        if (requestId !== summaryRequest.current) return; // มีคำขอใหม่กว่าแล้ว
        if (result.ok) setSummary(result.summary);
        else if (result.cartEmpty) router.replace("/cart");
        else setError(result.message);
      } catch (e) {
        if (e instanceof UnauthorizedError) toLogin();
        else setError(t("เชื่อมต่อ server ไม่ได้ กรุณาลองใหม่"));
      } finally {
        if (requestId === summaryRequest.current) setSummaryLoading(false);
      }
    },
    [router, toLogin],
  );

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    // setState เกิดหลัง await ใน loadSummary ไม่ใช่ใน effect ตรงๆ
    void loadSummary(fulfillment);
  }, [fulfillment, loadSummary, router]);

  // ─── เวลารับและสาขา ───
  const loadOptions = useCallback(async () => {
    try {
      setOptions(await fetchReceiveOptions());
    } catch {
      /* โหลดไม่ได้ — ปุ่มจ่ายจะบอกให้ลองใหม่ */
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(() => void loadOptions(), 0);
    const refresh = setInterval(() => void loadOptions(), OPTIONS_REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(refresh);
    };
  }, [loadOptions]);

  // ─── หมุดนี้ส่งจากสาขาไหน (รอให้หยุดขยับหมุดก่อนค่อยถาม) ───
  const settledPin = useDebouncedValue(deliveryPin, 400);
  const loadQuote = useCallback(async (pin: LatLng) => {
    try {
      const quote = await fetchDeliveryQuote(pin);
      setQuoted({ pin, quote });
    } catch {
      // ถามไม่ได้ก็ไม่กั้นลูกค้า — server ตรวจระยะและของซ้ำตอนเริ่มจ่าย
      setQuoted({ pin, quote: { status: "NO_BRANCH", branchName: null, km: null, maxKm: 0, missing: null } });
    }
  }, []);
  useEffect(() => {
    // setState เกิดหลัง await ใน loadQuote ไม่ใช่ใน effect ตรงๆ
    if (settledPin) void loadQuote(settledPin);
  }, [settledPin, loadQuote]);
  const quote = quoted && quoted.pin === deliveryPin ? quoted.quote : null;

  // ─── เติมชื่อ/เบอร์/ที่อยู่จากโปรไฟล์ (เฉพาะช่องที่ยังว่าง) ───
  useEffect(() => {
    let cancelled = false;
    const prefill = async () => {
      let profile: { fullname?: string; phone?: string; address?: string } = {};
      try {
        profile = JSON.parse(localStorage.getItem("user") || "{}");
      } catch {
        /* user ในเครื่องเสีย — ข้าม */
      }
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/profile/me`, { headers: authHeaders() });
        const data = res.ok ? await res.json() : null;
        if (data?.success && data.profile) profile = { ...profile, ...data.profile };
      } catch {
        /* โปรไฟล์โหลดไม่ได้ก็กรอกเองได้ */
      }
      if (cancelled) return;
      setRecipient((r) => ({
        ...r,
        name: r.name || profile.fullname || "",
        phone: r.phone || (profile.phone ?? "").replace(/\D/g, "").slice(0, 10),
        address: r.address || profile.address || "",
      }));
    };
    void prefill();
    return () => {
      cancelled = true;
    };
  }, []);

  // ─── ค่าที่ใช้จริง (ค่าที่เลือกไว้ต้องยังมีอยู่ในตัวเลือกล่าสุด) ───
  const branches = options?.branches ?? [];
  const branchId =
    pickedBranch !== null && branches.some((b) => b.id === pickedBranch && !b.missing)
      ? pickedBranch
      : branches.length === 1 && !branches[0].missing
        ? branches[0].id
        : null;
  const timeValid = (v: string | null) =>
    v !== null && (v === ASAP ? options?.asapAvailable === true : (options?.slots.some((s) => s.value === v) ?? false));
  const receiveAt = timeValid(pickedTime) ? pickedTime : options?.asapAvailable ? ASAP : null;

  const phone = checkPhone(recipient.phone, recipient.phoneTypedOther);
  const pickup = fulfillment === "pickup";

  /**
   * สิ่งแรกที่ยังขาด — null = พร้อมจ่าย
   * field = ช่องที่ต้องไปแก้ (กดปุ่มแล้วเลื่อนไปที่ช่องนั้น) · ไม่มี field = รอระบบ กดไม่ได้
   */
  const missing: { text: string; field?: CheckoutField } | null = blockOnline
    ? { text: t("ร้านปิดรับออเดอร์ออนไลน์ชั่วคราว") }
    : !summary || summaryLoading
      ? { text: t("กำลังโหลดยอด…") }
      : !recipient.name.trim()
        ? { text: t("กรอกชื่อผู้รับก่อน"), field: "name" }
        : !phone.valid
          ? { text: t("กรอกเบอร์โทรให้ครบก่อน"), field: "phone" }
          : !pickup && !recipient.address.trim()
            ? { text: t("กรอกที่อยู่จัดส่งก่อน"), field: "address" }
            : !pickup && !deliveryPin
              ? { text: t("ปักหมุดตำแหน่งจัดส่งบนแผนที่ก่อน"), field: "pin" }
              : !pickup && !quote
                ? { text: t("กำลังหาสาขาที่ใกล้ที่สุด…") }
                : !pickup && quote?.status === "OUT_OF_RANGE"
                  ? { text: t("อยู่นอกระยะจัดส่ง"), field: "pin" }
                  : !pickup && quote?.status === "OUT_OF_STOCK"
                    ? { text: t("ของไม่พอสำหรับจัดส่ง"), field: "pin" }
                    : pickup && branchId === null
                      ? { text: t("เลือกสาขาที่จะไปรับก่อน"), field: "branch" }
                      : !options
                        ? { text: t("กำลังโหลดเวลารับ…") }
                        : receiveAt === null
                          ? { text: t("เลือกเวลารับสินค้าก่อน"), field: "time" }
                          : !method
                            ? { text: t("เลือกวิธีชำระเงินก่อน"), field: "method" }
                            : null;

  const startPayment = async () => {
    if (missing !== null || !method || startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/checkout/intent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        // ข้อมูลการรับ + วิธีจ่ายเท่านั้น ไม่ส่งราคาหรือสถานะใดๆ
        body: JSON.stringify({
          fulfillment,
          receiverName: recipient.name.trim(),
          receiverPhone: recipient.phone,
          receiverAddress: pickup ? null : recipient.address.trim(),
          branchId: pickup ? branchId : null,
          deliveryLat: pickup ? null : deliveryPin?.lat,
          deliveryLng: pickup ? null : deliveryPin?.lng,
          receiveAt,
          note: recipient.note.trim() || null,
          paymentMethod: method,
        }),
      });
      if (res.status === 401) return toLogin();
      const data = await res.json().catch(() => ({}));

      if (res.status === 403 && data.storeClosed) {
        setError(
          (data.error || t("ขณะนี้ร้านปิดรับออเดอร์ออนไลน์ชั่วคราว")) + (data.reopenAt ? t(" (เปิดอีกครั้ง {reopenAt})", { reopenAt: data.reopenAt }) : ""),
        );
        return;
      }
      if (!res.ok || !data.success) {
        setError(data.error || t("ไม่สามารถเริ่มการชำระเงินได้"));
        // เวลา/สาขาอาจหมดไประหว่างกรอก ราคา/stock อาจเปลี่ยน
        void loadOptions();
        void loadSummary(fulfillment);
        if (!pickup && deliveryPin) void loadQuote(deliveryPin);
        return;
      }

      localStorage.setItem("lastOrderId", String(data.orderId));
      setIntent(toActiveIntent(method, data, summary?.total ?? 0));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError(t("เชื่อมต่อ server ไม่ได้ กรุณาลองใหม่"));
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  };

  /** ปุ่มจ่าย: พร้อมแล้ว = เริ่มจ่าย · ยังขาดช่องไหน = เลื่อนไปที่ช่องนั้นให้ */
  const onPayButton = () => {
    if (missing?.field) return goToField(missing.field);
    void startPayment();
  };

  /** จ่ายสำเร็จ หรือแจ้งโอนแล้ว — หน้า success ถามสถานะจริงจาก backend เอง */
  const handlePaid = () => {
    window.dispatchEvent(new Event("cartUpdated"));
    router.push(`/checkout/success?order_id=${intent?.orderId ?? ""}`);
  };

  /** กลับมาหน้าฟอร์ม — order เดิมถูกยกเลิกไปแล้วจาก panel */
  const handleCancelPayment = () => {
    setIntent(null);
    setNotice(t("ยกเลิกแล้ว สินค้ายังอยู่ในตะกร้า เลือกวิธีชำระเงินใหม่ได้เลย"));
    void loadSummary(fulfillment);
    void loadOptions();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!summary && summaryLoading) return <PageLoader />;

  // ═══ โหมดจ่ายเงิน ═══
  if (intent) {
    return (
      <div className="min-h-screen bg-cream font-body text-ink">
        <main className="mx-auto max-w-[560px] px-4 pt-8 pb-28 sm:pt-12">
          <CheckoutSteps current={2} />
          <PaymentPanel intent={intent} onDone={handlePaid} onCancel={handleCancelPayment} />
        </main>
      </div>
    );
  }

  const deliveryFee = shippingFeeFor(summary?.subtotal ?? 0);
  const payLabel = method ? `${t(PAY_LABEL[method])} · ${formatBaht(summary?.total ?? 0)}` : "";
  const itemCount = summary?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

  // ═══ โหมดกรอกฟอร์ม ═══
  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      {/* < lg เว้นล่างให้แถบจ่ายเงิน (~84px) + แถบนำทาง (96px) */}
      <main className="mx-auto max-w-[1240px] px-4 pt-8 pb-[calc(200px+env(safe-area-inset-bottom))] sm:px-6 lg:pt-12 lg:pb-24">
        <PageHeader className="mb-4" title={t("ชำระเงิน")} backHref="/cart" backLabel={t("กลับไปตะกร้า")} />
        <CheckoutSteps current={2} />

        {blockOnline && (
          <Banner tone="warn">
            {closedMessage || t("ขณะนี้ร้านปิดรับออเดอร์ออนไลน์ชั่วคราว")}
            {reopenAt ? t(" (เปิดอีกครั้ง {reopenAt})", { reopenAt: reopenAt }) : ""}
          </Banner>
        )}
        {notice && <Banner tone="info">{notice}</Banner>}
        {error && <Banner tone="error">{error}</Banner>}

        <div className="flex flex-wrap items-start gap-8">
          <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
            <Section title={t("รับสินค้าแบบไหน")}>
              <div role="radiogroup" aria-label={t("วิธีรับสินค้า")} className="flex flex-col gap-2">
                <ChoiceCard
                  checked={!pickup}
                  onSelect={() => setFulfillment("delivery")}
                  title={t("จัดส่งถึงบ้าน")}
                  description={t("ส่งถึงที่อยู่ของคุณ · ส่งฟรีเมื่อซื้อเกิน 500 ฿")}
                  trailing={deliveryFee === 0 ? t("ส่งฟรี") : t("+{deliveryFee} ฿", { deliveryFee: deliveryFee })}
                />
                <ChoiceCard
                  checked={pickup}
                  onSelect={() => setFulfillment("pickup")}
                  disabled={options !== null && branches.length === 0}
                  title={t("มารับที่ร้าน")}
                  description={options !== null && branches.length === 0 ? t("ยังไม่มีสาขาเปิดรับ") : t("ไม่ต้องกรอกที่อยู่ ไม่มีค่าส่ง")}
                  trailing={t("ไม่มีค่าส่ง")}
                />
              </div>
            </Section>

            <Section title={t("ข้อมูลผู้รับ")}>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div {...fieldAnchor("name")}>
                  <TextField
                    label={t("ชื่อผู้รับ")}
                    autoComplete="name"
                    maxLength={100}
                    value={recipient.name}
                    onChange={(e) => setRecipient((r) => ({ ...r, name: e.target.value }))}
                  />
                </div>
                <div {...fieldAnchor("phone")}>
                  <TextField
                    label={t("เบอร์โทร")}
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="0XX-XXX-XXXX"
                    value={formatPhone(recipient.phone)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setRecipient((r) => ({
                        ...r,
                        phone: raw.replace(/\D/g, "").slice(0, 10),
                        phoneTypedOther: /[^\d\-\s]/.test(raw),
                      }));
                    }}
                    help={phone.help}
                    tone={phone.tone}
                  />
                </div>
              </div>

              {pickup ? (
                <fieldset className="m-0 border-0 p-0" {...fieldAnchor("branch")}>
                  <legend className="mb-2 p-0 text-sm text-muted">{t("สาขาที่จะไปรับ")}</legend>
                  {options === null ? (
                    <SkeletonRegion className="flex flex-col gap-2">
                      <Skeleton className="h-16 rounded-2xl" />
                      <Skeleton className="h-16 rounded-2xl" />
                    </SkeletonRegion>
                  ) : (
                    <div role="radiogroup" aria-label={t("สาขาที่จะไปรับ")} className="flex flex-col gap-2">
                      {branches.map((b) => (
                        <ChoiceCard
                          key={b.id}
                          checked={branchId === b.id}
                          onSelect={() => setPickedBranch(b.id)}
                          title={b.name}
                          disabled={Boolean(b.missing)}
                          description={
                            b.missing
                              ? t("ของไม่พอ: {items}", { items: b.missing })
                              : [b.address, b.hours].filter(Boolean).join(" · ") || undefined
                          }
                        />
                      ))}
                    </div>
                  )}
                </fieldset>
              ) : (
                <>
                  <div {...fieldAnchor("address")}>
                    <TextField
                      multiline
                      label={t("ที่อยู่จัดส่ง")}
                      autoComplete="street-address"
                      maxLength={500}
                      rows={3}
                      placeholder={t("บ้านเลขที่ ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์")}
                      value={recipient.address}
                      onChange={(e) => {
                        addressFill.onTyped();
                        setRecipient((r) => ({ ...r, address: e.target.value }));
                      }}
                      help={
                        addressFill.loading
                          ? t("กำลังหาที่อยู่จากหมุด…")
                          : addressFill.failed
                            ? t("หาที่อยู่ของหมุดนี้ไม่ได้ พิมพ์เองได้เลย")
                            : addressFill.autoFilled
                              ? t("เติมจากหมุดให้แล้ว (ข้อมูล OpenStreetMap) — เพิ่มบ้านเลขที่ ชื่ออาคาร หรือห้องให้ครบ")
                              : undefined
                      }
                    />
                    {addressFill.canUndo && (
                      <Button className="mt-2" variant="secondary" size="sm" onClick={addressFill.undo}>
                        {t("ใช้ที่อยู่เดิม")}
                      </Button>
                    )}
                  </div>
                  <div {...fieldAnchor("pin")}>
                    <DeliveryPinPicker
                      value={deliveryPin}
                      onChange={(pin, fromCurrentLocation) => {
                        setDeliveryPin(pin);
                        void addressFill.fillFrom(pin, fromCurrentLocation);
                      }}
                    />
                    {deliveryPin && (
                      <div className="mt-3">
                        <DeliveryBranchNote quote={quote} />
                      </div>
                    )}
                  </div>
                </>
              )}

              {options === null ? (
                <SkeletonRegion className="flex flex-col gap-2">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-12 rounded-2xl" />
                </SkeletonRegion>
              ) : (
                <div {...fieldAnchor("time")}>
                  <ReceiveTimePicker
                    legend={pickup ? t("เวลามารับที่ร้าน") : t("เวลาที่สะดวกรับของ")}
                    asapAvailable={options.asapAvailable}
                    slots={options.slots}
                    value={receiveAt}
                    onChange={setPickedTime}
                  />
                </div>
              )}

              <TextField
                multiline
                label={t("หมายเหตุ (ไม่บังคับ)")}
                maxLength={500}
                rows={2}
                placeholder={pickup ? t("เช่น ใส่กล่องแยก / ขอเทียน 1 เล่ม") : t("เช่น ไม่ใส่เทียน / โทรก่อนส่ง")}
                value={recipient.note}
                onChange={(e) => setRecipient((r) => ({ ...r, note: e.target.value }))}
              />
            </Section>

            <Section title={t("รายการสินค้า · {itemCount} ชิ้น", { itemCount: itemCount })}>
              <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
                {summary?.items.map((item, i) => (
                  // สินค้าเดียวกันแต่หมายเหตุต่างกันเป็นคนละแถว — ใส่ลำดับใน key กันซ้ำ
                  <li key={`${i}-${item.productId}-${item.selectedOption ?? ""}`} className="flex items-center gap-3.5">
                    <span className="size-14 flex-none overflow-hidden rounded-[14px] bg-sand">
                      {item.image && (
                        // รูปสินค้ามาจากหลายโดเมน (ตั้งค่าใน admin) — ใช้ img ธรรมดา
                        <img src={item.image} alt="" className="size-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold break-words">{item.productName}</span>
                      <span className="block text-sm text-muted">
                        {[item.selectedOption, `× ${item.quantity}`].filter(Boolean).join(" · ")}
                      </span>
                      <ItemNoteText note={item.note} />
                    </span>
                    <span className="flex-none font-semibold">{formatBaht(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          </div>

          <aside
            className="flex w-full min-w-0 flex-col gap-5 rounded-[28px] border border-line bg-white p-5 sm:p-7 lg:sticky lg:top-24 lg:w-auto lg:flex-[1_1_380px]"
            aria-label={t("ชำระเงิน")}
          >
            <fieldset className="m-0 border-0 p-0" {...fieldAnchor("method")}>
              <legend className="mb-2 p-0 text-sm font-semibold text-muted">{t("วิธีชำระเงิน")}</legend>
              <div role="radiogroup" aria-label={t("วิธีชำระเงิน")} className="flex flex-col gap-2">
                {METHODS.map((m) => (
                  <ChoiceCard
                    key={m.value}
                    checked={method === m.value}
                    onSelect={() => setMethod(m.value)}
                    title={t(m.title)}
                    description={t(m.description)}
                  />
                ))}
              </div>
            </fieldset>

            <dl className={cx("m-0 flex flex-col gap-2 border-t border-line pt-4", summaryLoading && "opacity-60")}>
              <Line label={t("ยอดสินค้า")} value={formatBaht(summary?.subtotal ?? 0)} />
              <Line
                label={pickup ? t("ค่าส่ง (มารับที่ร้าน)") : t("ค่าจัดส่ง")}
                value={(summary?.shipping ?? 0) === 0 ? t("ฟรี") : formatBaht(summary?.shipping ?? 0)}
              />
              <div className="flex items-baseline justify-between pt-1">
                <dt className="font-semibold">{t("ยอดชำระ")}</dt>
                <dd className="m-0 text-[28px] font-bold">{formatBaht(summary?.total ?? 0)}</dd>
              </div>
            </dl>

            {/* มือถือ / iPad แนวตั้งใช้ปุ่มในแถบติดล่างแทน (ปุ่มหลักมีปุ่มเดียวต่อหน้าจอ) */}
            <div className="hidden lg:block">
              <PayButton missing={missing} starting={starting} label={payLabel} onClick={onPayButton} />
            </div>
          </aside>
        </div>
      </main>

      {/* แถบยอดชำระ + ปุ่มจ่ายติดล่างจอ (< lg) — ลอยเหนือแถบนำทางของ AppNav ไม่ต้องเลื่อนลงไปหาปุ่ม */}
      <div className="fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-30 px-3 lg:hidden">
        <div className="mx-auto flex max-w-[560px] items-center gap-3 rounded-[24px] border border-line bg-white p-3 shadow-lg">
          <div className="flex-none pl-1">
            <p className="m-0 text-xs text-muted">{t("ยอดชำระ")}</p>
            <p className="m-0 text-lg font-bold">{formatBaht(summary?.total ?? 0)}</p>
          </div>
          <div className="min-w-0 flex-1">
            <PayButton missing={missing} starting={starting} label={payLabel} onClick={onPayButton} compact />
          </div>
        </div>
      </div>
    </div>
  );
}

/** ช่องที่ปุ่มจ่ายพาไปได้เมื่อยังกรอกไม่ครบ */
type CheckoutField = "name" | "phone" | "address" | "pin" | "branch" | "time" | "method";

const fieldAnchor = (field: CheckoutField) => ({ "data-checkout-field": field });

/** เลื่อนไปที่ช่องที่ยังขาด แล้ววางเคอร์เซอร์ในช่องพิมพ์ (ถ้ามี) */
function goToField(field: CheckoutField) {
  const el = document.querySelector<HTMLElement>(`[data-checkout-field="${field}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
}

/**
 * ปุ่มจ่าย — พร้อมแล้วเป็นปุ่มหลักทึบ · ยังขาดอะไรเป็นปุ่มเส้นขอบที่บอกสิ่งที่ขาดและพาไปที่ช่องนั้น
 * รอระบบ (โหลดยอด / ร้านปิด) กดไม่ได้
 */
function PayButton({
  missing,
  starting,
  label,
  onClick,
  compact = false,
}: {
  missing: { text: string; field?: CheckoutField } | null;
  starting: boolean;
  label: string;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <Button
      size={compact ? "md" : "lg"}
      block
      variant={missing ? "secondary" : "primary"}
      disabled={missing !== null && !missing.field}
      loading={starting}
      onClick={onClick}
      className={compact ? "px-4 leading-snug" : undefined}
    >
      {missing ? missing.text : label}
    </Button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[28px] border border-line bg-white p-5 sm:p-7">
      <h2 className="m-0 text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-muted">
      <dt>{label}</dt>
      <dd className="m-0 text-ink">{value}</dd>
    </div>
  );
}

const BANNER = {
  warn: "border-warn-line bg-warn-bg text-warn-ink",
  info: "border-line bg-white text-body",
  error: "border-danger-line bg-danger-soft text-danger",
} as const;

function Banner({ tone, children }: { tone: keyof typeof BANNER; children: React.ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={cx("m-0 mb-5 rounded-2xl border px-4 py-3 text-[15px]", BANNER[tone])}>
      {children}
    </p>
  );
}
