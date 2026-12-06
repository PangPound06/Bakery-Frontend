"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { Config } from "@/app/Config";
import {
  Reservation,
  TimeSlot,
  CreateReservationRequest,
} from "@/types/reservation";
import { t } from "@/lib/i18n";
import { SkeletonRegion } from "@/components/ds";
import { ListRowsSkeleton } from "@/components/skeletons";

const TABLES = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22,
  23, 24, 25, 26, 27, 28, 29, 30,
];

const STATUS_LABEL: Record<string, string> = {
  pending: "รอยืนยัน",
  confirmed: "ยืนยันแล้ว",
  cancelled: "ยกเลิกแล้ว",
  completed: "เสร็จสิ้น",
};

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-warn-soft text-body border border-line",
  confirmed: "bg-success-soft  text-success  border border-success-soft",
  cancelled: "bg-danger-soft    text-error    border border-danger-line",
  completed: "bg-sand   text-muted   border border-line",
};

export default function ReservationPage() {
  const router = useRouter();

  // ── Form state ──────────────────────────────────────────────────────────
  const [tableNo, setTableNo] = useState("");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedTime, setSelectedTime] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [note, setNote] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // ── My reservations ─────────────────────────────────────────────────────
  const [myReservations, setMyReservations] = useState<Reservation[]>([]);
  const [loadingMy, setLoadingMy] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  const fetchMyReservations = useCallback(async () => {
    setLoadingMy(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reservations/my`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      setMyReservations(Array.isArray(data) ? data : []);
    } catch {
      // เครือข่ายสะดุด — ปล่อยรายการเดิมไว้ กดรีเฟรชได้
    } finally {
      setLoadingMy(false);
    }
  }, [router]);

  // ── Auth check ──────────────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }
    fetchMyReservations();
  }, [router, fetchMyReservations]);

  // ── Fetch time slots ────────────────────────────────────────────────────
  useEffect(() => {
    if (!tableNo || !date) {
      setSlots([]);
      setSelectedTime("");
      return;
    }
    setLoadingSlots(true);
    setSelectedTime("");
    fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/reservations/availability?tableNo=${tableNo}&date=${date}`,
      {
        headers: { "x-api-key": Config.apiKey },
      },
    )
      .then((r) => r.json())
      .then((d) => setSlots(d.slots || []))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [tableNo, date]);


  // ── Submit ──────────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTime) {
      Swal.fire({
        icon: "warning",
        title: t("กรุณาเลือกเวลา"),
        timer: 1500,
        showConfirmButton: false,
      });
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const body: CreateReservationRequest = {
        tableNo,
        reservationDate: date,
        reservationTime: selectedTime,
        partySize,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        note,
      };

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reservations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        },
      );
      const data = await res.json();

      if (res.ok) {
        await Swal.fire({
          icon: "success",
          title: t("จองโต๊ะสำเร็จ!"),
          html: t("รหัสการจอง: <b class=\"font-mono\">{reservationCode}</b>", { reservationCode: data.reservationCode }),
          confirmButtonText: t("ตกลง"),
          confirmButtonColor: "#a84a0e",
        });
        setTableNo("");
        setDate("");
        setSelectedTime("");
        setCustomerName("");
        setCustomerPhone("");
        setNote("");
        setPartySize(2);
        fetchMyReservations();
      } else {
        Swal.fire({
          icon: "error",
          title: t("เกิดข้อผิดพลาด"),
          text: data.message || t("ไม่สามารถจองได้"),
        });
      }
    } catch {
      Swal.fire({
        icon: "error",
        title: t("เกิดข้อผิดพลาด"),
        text: t("ไม่สามารถเชื่อมต่อ server ได้"),
      });
    } finally {
      setSubmitting(false);
    }
  }

  // ── Cancel ──────────────────────────────────────────────────────────────
  async function handleCancel(id: number, code: string) {
    const result = await Swal.fire({
      icon: "warning",
      title: t("ยืนยันการยกเลิก?"),
      text: t("รหัส {code}", { code: code }),
      showCancelButton: true,
      confirmButtonText: t("ยกเลิกการจอง"),
      cancelButtonText: t("ย้อนกลับ"),
      confirmButtonColor: "#b3261e",
    });
    if (!result.isConfirmed) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reservations/${id}/cancel`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await res.json();
      if (res.ok) {
        Swal.fire({
          icon: "success",
          title: t("ยกเลิกสำเร็จ"),
          timer: 1200,
          showConfirmButton: false,
        });
        fetchMyReservations();
      } else {
        Swal.fire({
          icon: "error",
          title: t("เกิดข้อผิดพลาด"),
          text: data.message,
        });
      }
    } catch {
      Swal.fire({ icon: "error", title: t("ไม่สามารถเชื่อมต่อได้") });
    }
  }

  return (
    <div className="min-h-screen bg-warn-bg pb-16">
      {/* ── Page Header ── */}
      <div className="bg-white border-b border-line px-4 py-5">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          {/* ✅ ปุ่มย้อนกลับ */}
          <button
            type="button"
            onClick={() => router.back()}
            aria-label={t("ย้อนกลับ")}
            className="w-10 h-10 flex items-center justify-center rounded-full text-brick hover:bg-warn-bg active:bg-warn-soft transition-colors shrink-0"
          >
            <i className="fa-solid fa-chevron-left text-lg" />
          </button>

          {/* ── Title ── */}
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-ink">
              <i className="fa-solid fa-calendar-check mr-2 text-brick" />
              {t("จองโต๊ะอาหาร")}
            </h1>
            <p className="text-sm text-muted mt-0.5">
              {t("เลือกโต๊ะ วัน และเวลาที่ต้องการ")}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ─────────────────── ฟอร์มจองโต๊ะ ─────────────────── */}
        <div className="bg-white rounded-2xl shadow-sm border border-line p-6">
          <h2 className="text-lg font-semibold text-ink mb-5">
            <i className="fa-solid fa-pen-to-square mr-2 text-brick" />
            {t("ข้อมูลการจอง")}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* โต๊ะ */}
            <div>
              <label className="block text-sm font-medium text-body mb-2">
                {t("เลือกโต๊ะ")} <span className="text-error">*</span>
              </label>

              <div className="space-y-4">
                {[
                  {
                    label: t("โต๊ะ 2 ที่นั่ง"),
                    tables: TABLES.slice(0, 5),
                    base: "bg-new-soft text-subtle hover:bg-new-soft",
                  },
                  {
                    label: t("โต๊ะ 4 ที่นั่ง"),
                    tables: TABLES.slice(5, 25),
                    base: "bg-warn-soft text-body hover:bg-warn-line",
                  },
                  {
                    label: t("โต๊ะ 8 ที่นั่ง"),
                    tables: TABLES.slice(25, 30),
                    base: "bg-danger-soft text-body hover:bg-danger-line",
                  },
                ].map((group) => (
                  <div key={group.label}>
                    <p className="text-xs text-muted font-medium mb-2">
                      🪑 {group.label}
                    </p>
                    <div className="grid grid-cols-5 gap-2">
                      {group.tables.map((table) => (
                        <button
                          type="button"
                          key={table}
                          onClick={() => setTableNo(String(table))}
                          className={`h-11 rounded-xl text-base font-bold transition-all duration-200 ${
                            tableNo === String(table)
                              ? "bg-brick text-white shadow-md"
                              : group.base
                          }`}
                        >
                          {table}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* วันที่ */}
            <div>
              <label className="block text-sm font-medium text-body mb-2">
                {t("วันที่")} <span className="text-error">*</span>
              </label>
              <input
                type="date"
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full border border-line rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brick focus:ring-1 focus:ring-brick/20"
              />
            </div>

            {/* เวลา */}
            {tableNo && date && (
              <div>
                <label className="block text-sm font-medium text-body mb-2">
                  {t("เวลา")} <span className="text-error">*</span>
                  {loadingSlots && (
                    <span className="ml-2 text-xs text-muted font-normal">
                      <i className="fa-solid fa-spinner fa-spin" /> {t("กำลังโหลด...")}
                    </span>
                  )}
                </label>
                {!loadingSlots && slots.length === 0 && (
                  <p className="text-sm text-danger-line">{t("ไม่มีช่วงเวลาในวันนี้")}</p>
                )}
                {!loadingSlots && slots.length > 0 && (
                  <div className="grid grid-cols-4 gap-1.5 max-h-44 overflow-y-auto pr-1">
                    {slots.map((slot) => (
                      <button
                        type="button"
                        key={slot.time}
                        disabled={!slot.available}
                        onClick={() =>
                          slot.available && setSelectedTime(slot.time)
                        }
                        className={`py-1.5 rounded-lg text-xs font-medium border transition-all ${
                          !slot.available
                            ? "bg-sand text-faint border-line cursor-not-allowed line-through"
                            : selectedTime === slot.time
                              ? "bg-brick text-white border-brick"
                              : "bg-white text-subtle border-line hover:border-brick"
                        }`}
                      >
                        {slot.time}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* จำนวนคน */}
            <div>
              <label className="block text-sm font-medium text-body mb-2">
                {t("จำนวนคน")} <span className="text-error">*</span>
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPartySize((v) => Math.max(1, v - 1))}
                  className="w-9 h-9 rounded-full border border-line text-subtle font-bold text-lg hover:bg-sand transition-colors"
                >
                  −
                </button>
                <span className="w-8 text-center text-lg font-bold text-ink">
                  {partySize}
                </span>
                <button
                  type="button"
                  onClick={() => setPartySize((v) => Math.min(20, v + 1))}
                  className="w-9 h-9 rounded-full border border-line text-subtle font-bold text-lg hover:bg-sand transition-colors"
                >
                  +
                </button>
                <span className="text-sm text-muted">{t("คน (สูงสุด 20)")}</span>
              </div>
            </div>

            {/* ชื่อ */}
            <div>
              <label className="block text-sm font-medium text-body mb-2">
                {t("ชื่อผู้จอง")} <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                placeholder={t("ชื่อ-นามสกุล")}
                className="w-full border border-line rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brick focus:ring-1 focus:ring-brick/20 placeholder-faint"
              />
            </div>

            {/* เบอร์โทร */}
            <div>
              <label className="block text-sm font-medium text-body mb-2">
                {t("เบอร์โทรศัพท์")} <span className="text-error">*</span>
              </label>
              <input
                type="tel"
                inputMode="numeric"
                value={customerPhone}
                onChange={(e) => {
                  // กรองเฉพาะตัวเลข — ลบทุกอย่างที่ไม่ใช่ 0-9
                  const onlyNums = e.target.value.replace(/\D/g, "");
                  setCustomerPhone(onlyNums);
                }}
                required
                placeholder="0812345678"
                className="w-full border border-line rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brick focus:ring-1 focus:ring-brick/20 placeholder-faint"
              />
            </div>

            {/* หมายเหตุ */}
            <div>
              <label className="block text-sm font-medium text-body mb-2">
                {t("หมายเหตุ (ถ้ามี)")}
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder={t("เช่น ขอโต๊ะริมหน้าต่าง, วันเกิด...")}
                className="w-full border border-line rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brick focus:ring-1 focus:ring-brick/20 placeholder-faint resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={
                submitting ||
                !tableNo ||
                !date ||
                !selectedTime ||
                !customerName ||
                !customerPhone
              }
              className="w-full py-3 bg-brick text-white font-semibold rounded-full hover:bg-brick-hover active:bg-brick-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm shadow-sm"
            >
              {submitting ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin mr-2" />
                  {t("กำลังจอง...")}
                </>
              ) : (
                <>
                  <i className="fa-solid fa-calendar-check mr-2" />
                  {t("ยืนยันการจอง")}
                </>
              )}
            </button>
          </form>
        </div>

        {/* ─────────────────── การจองคิว ─────────────────── */}
        <div className="bg-white rounded-2xl shadow-sm border border-line p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-ink">
              <i className="fa-solid fa-clock-rotate-left mr-2 text-brick" />
              {t("การจองคิว")}
            </h2>
            <button
              onClick={fetchMyReservations}
              className="text-xs text-muted hover:text-brick transition-colors"
            >
              <i className="fa-solid fa-rotate-right mr-1" />
              {t("รีเฟรช")}
            </button>
          </div>

          {loadingMy ? (
            <SkeletonRegion>
              <ListRowsSkeleton rows={2} thumb={false} rowClassName="rounded-xl border border-line p-4" />
            </SkeletonRegion>
          ) : myReservations.length === 0 ? (
            <div className="py-12 text-center text-muted text-sm">
              <i className="fa-solid fa-calendar-xmark text-3xl mb-3 block opacity-30" />
              {t("ยังไม่มีการจอง")}
            </div>
          ) : (
            <div className="space-y-3 max-h-[580px] overflow-y-auto pr-0.5">
              {myReservations.map((r) => (
                <div
                  key={r.id}
                  className="border border-line rounded-xl p-4 bg-sand hover:border-line transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-ink text-sm">
                          <i className="fa-solid fa-chair mr-1 text-brick" />
                          {t("โต๊ะ")} {r.tableNo}
                        </span>
                      </div>
                      <div className="text-xs text-muted space-y-0.5">
                        <div>
                          <i className="fa-solid fa-calendar mr-1.5" />
                          {r.reservationDate}{" "}
                          <i className="fa-solid fa-clock ml-2 mr-1" />
                          {r.reservationTime} {t("น.")}
                        </div>
                        <div>
                          <i className="fa-solid fa-users mr-1.5" />
                          {r.partySize} {t("คน \u00a0·\u00a0")}
                          <i className="fa-solid fa-user mr-1" />
                          {r.customerName}
                        </div>
                        <div>
                          <i className="fa-solid fa-phone mr-1.5" />
                          {r.customerPhone}
                        </div>
                        {r.note && (
                          <div className="italic text-muted">
                            <i className="fa-solid fa-note-sticky mr-1" />
                            &ldquo;{r.note}&rdquo;
                          </div>
                        )}
                        <div className="font-mono text-muted pt-0.5">
                          {r.reservationCode}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap ${STATUS_STYLE[r.status]}`}
                    >
                      {t(STATUS_LABEL[r.status] ?? r.status)}
                    </span>
                  </div>

                  {(r.status === "pending" || r.status === "confirmed") && (
                    <button
                      onClick={() => handleCancel(r.id, r.reservationCode)}
                      className="mt-3 w-full py-1.5 text-xs border border-danger-line text-danger-line rounded-lg hover:bg-danger-soft hover:text-error transition-colors"
                    >
                      <i className="fa-solid fa-xmark mr-1" />
                      {t("ยกเลิกการจอง")}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
