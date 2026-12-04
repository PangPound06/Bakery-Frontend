"use client";

import { useState, useEffect, useCallback } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Swal from "sweetalert2";
import { Reservation } from "@/types/reservation";
import { t, dateLocale } from "@/lib/i18n";

const STATUS_LABEL: Record<string, string> = {
  pending: "รอยืนยัน",
  confirmed: "ยืนยันแล้ว",
  cancelled: "ยกเลิกแล้ว",
  completed: "เสร็จสิ้น",
};

type StatusStyle = {
  badge: string;
  bgGradient: string;
  icon: string;
};

const STATUS_CONFIG: Record<string, StatusStyle> = {
  pending: {
    badge: "bg-warn-soft text-body border border-line",
    bgGradient: "bg-warn-bg",
    icon: "⏳",
  },
  confirmed: {
    badge: "bg-success-soft text-success border border-success-soft",
    bgGradient: "bg-success-soft",
    icon: "✅",
  },
  cancelled: {
    badge: "bg-danger-soft text-danger border border-danger-line",
    bgGradient: "bg-danger-soft",
    icon: "❌",
  },
  completed: {
    badge: "bg-new-soft text-new-ink border border-line",
    bgGradient: "bg-new-soft",
    icon: "🎉",
  },
};

type TabFilter = "all" | "upcoming" | "past";

export default function MyReservationsPage() {
  const router = useRouter();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabFilter>("upcoming");
  const [statusFilter, setStatusFilter] = useState<string>("");

  const getToken = () => localStorage.getItem("token") || "";

  const fetchMyReservations = useCallback(async () => {
    setLoading(true);
    try {
      const token = getToken();
      if (!token) {
        router.replace("/login");
        return;
      }
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reservations/my`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      setReservations(Array.isArray(data) ? data : []);
    } catch {
      Swal.fire({
        icon: "error",
        title: t("โหลดข้อมูลไม่สำเร็จ"),
        timer: 1500,
        showConfirmButton: false,
      });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchMyReservations();
  }, [fetchMyReservations]);

  async function handleCancel(id: number, code: string) {
    const result = await Swal.fire({
      icon: "warning",
      title: t("ยืนยันการยกเลิก?"),
      html: t("รหัส <b class=\"font-mono\">{code}</b><div class=\"text-sm text-muted mt-2\">การจองนี้จะถูกยกเลิก</div>", { code: code }),
      showCancelButton: true,
      confirmButtonText: t("ยืนยันยกเลิก"),
      cancelButtonText: t("ไม่ยกเลิก"),
      confirmButtonColor: "#b3261e",
      cancelButtonColor: "#6b5e52",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/reservations/${id}/cancel`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${getToken()}` },
        },
      );
      const data = await res.json();
      if (res.ok) {
        Swal.fire({
          icon: "success",
          title: t("ยกเลิกสำเร็จ"),
          timer: 1200,
          showConfirmButton: false,
          confirmButtonColor: "#a84a0e",
        });
        fetchMyReservations();
      } else {
        Swal.fire({
          icon: "error",
          title: t("เกิดข้อผิดพลาด"),
          text: data.message,
          confirmButtonColor: "#a84a0e",
        });
      }
    } catch {
      Swal.fire({
        icon: "error",
        title: t("ไม่สามารถเชื่อมต่อได้"),
        confirmButtonColor: "#a84a0e",
      });
    }
  }

  const today = new Date().toISOString().split("T")[0];

  const filtered = reservations.filter((r) => {
    if (tab === "upcoming") {
      if (r.reservationDate < today) return false;
      if (r.status === "cancelled" || r.status === "completed") return false;
    } else if (tab === "past") {
      if (
        r.reservationDate >= today &&
        r.status !== "cancelled" &&
        r.status !== "completed"
      ) {
        return false;
      }
    }
    if (statusFilter && r.status !== statusFilter) return false;
    return true;
  });

  function daysUntil(dateStr: string): number {
    const target = new Date(dateStr);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return Math.ceil(
      (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
  }

  function getDaysLabel(dateStr: string): string {
    const d = daysUntil(dateStr);
    if (d === 0) return t("วันนี้");
    if (d === 1) return t("พรุ่งนี้");
    if (d > 0) return t("อีก {d} วัน", { d: d });
    return t("{v0} วันที่แล้ว", { v0: -d });
  }

  function formatDateThai(dateStr: string): string {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(dateLocale(), {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  if (loading)
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-12 h-12 rounded-full animate-spin"
            style={{
              borderWidth: 3,
              borderStyle: "solid",
              borderColor: "#a84a0e transparent transparent transparent",
            }}
          ></div>
          <p className="text-body text-sm font-medium">
            {t("กำลังโหลดข้อมูล...")}
          </p>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-cream   py-8">
      <div className="max-w-4xl mx-auto px-4">
        <PageHeader className="mb-5 sm:mb-8" title={t("การจองคิว")} backHref="/user" backLabel={t("กลับไปหน้าบัญชี")}
          sub={t("การจองทั้งหมด {length} รายการ", { length: filtered.length })} />

        {/* ── Grid Layout ── */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* ── Sidebar ── */}
          <div className="hidden md:block md:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-4">
              <nav className="space-y-2">
                <Link
                  href="/user/profile"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-sand text-body"
                >
                  <span>👤</span> {t("ข้อมูลส่วนตัว")}
                </Link>
                <Link
                  href="/user/orders"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-sand text-body"
                >
                  <span>📋</span> {t("รายการสั่งซื้อ")}
                </Link>
                <Link
                  href="/user/search-order"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-sand text-body"
                >
                  <span>🔍</span> {t("ค้นหาคำสั่งซื้อ")}
                </Link>

                {/* 🟢 เมนูที่เลือกอยู่ (Active) เปลี่ยนคลาสให้ตรงกับหน้า Orders */}
                <Link
                  href="/user/reservations"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-warn-soft text-body font-medium"
                >
                  <span>📅</span> {t("การจองคิว")}
                </Link>

                <Link
                  href="/user/favorites"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-sand text-body"
                >
                  <span>❤️</span> {t("รายการโปรด")}
                </Link>
                <Link
                  href="/user/settings"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-sand text-body"
                >
                  <span>⚙️</span> {t("ตั้งค่า")}
                </Link>
              </nav>
            </div>
          </div>

          {/* ── Main Content ── */}
          <div className="md:col-span-3 space-y-4">
            {/* Filter Card */}
            <div className="bg-white rounded-2xl shadow-lg p-4">
              {/* Main Tabs */}
              <div className="flex flex-wrap gap-2">
                {[
                  { value: "upcoming", label: t("🕐 กำลังจะมาถึง") },
                  { value: "all", label: t("📋 ทั้งหมด") },
                  { value: "past", label: t("🗂️ ผ่านมาแล้ว") },
                ].map((tabOption) => (
                  <button
                    key={tabOption.value}
                    onClick={() => {
                      setTab(tabOption.value as TabFilter);
                      setStatusFilter("");
                    }}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      tab === tabOption.value
                        ? "bg-brick text-white shadow"
                        : "bg-sand text-ink hover:bg-line"
                    }`}
                  >
                    {tabOption.label}
                  </button>
                ))}
              </div>

              {/* Status filter (only in "all" tab) */}
              {tab === "all" && (
                <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t">
                  {[
                    { val: "", label: t("ทั้งหมด") },
                    { val: "pending", label: t("⏳ รอยืนยัน") },
                    { val: "confirmed", label: t("✅ ยืนยันแล้ว") },
                    { val: "completed", label: t("🎉 เสร็จสิ้น") },
                    { val: "cancelled", label: t("❌ ยกเลิก") },
                  ].map((s) => (
                    <button
                      key={s.val}
                      onClick={() => setStatusFilter(s.val)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        statusFilter === s.val
                          ? "bg-brick text-white"
                          : "bg-sand text-ink hover:bg-line"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* List */}
            {filtered.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <div className="text-6xl mb-4">📭</div>
                <p className="text-muted text-lg font-medium mb-1">
                  {tab === "upcoming"
                    ? t("ไม่มีการจองที่จะมาถึง")
                    : tab === "past"
                      ? t("ไม่มีประวัติการจอง")
                      : t("ยังไม่มีการจอง")}
                </p>
                <p className="text-sm text-muted mb-5">
                  {t("เริ่มจองโต๊ะแรกของคุณตอนนี้")}
                </p>
                <Link
                  href="/reservation"
                  className="inline-block px-6 py-3 bg-brick text-white font-medium rounded-full hover:bg-brick-hover transition-colors"
                >
                  {t("➕ จองโต๊ะใหม่")}
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {filtered.map((r) => {
                  const config = STATUS_CONFIG[r.status];
                  const days = daysUntil(r.reservationDate);
                  const isUpcoming =
                    days >= 0 &&
                    r.status !== "cancelled" &&
                    r.status !== "completed";

                  return (
                    <div
                      key={r.id}
                      className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
                    >
                      {/* Card Header */}
                      <div className="flex items-center justify-between p-4 bg-sand border-b">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{config.icon}</span>
                          <div>
                            <p className="font-semibold text-body">
                              {t("การจอง #")}{r.reservationCode}
                            </p>
                            <p className="text-xs text-muted">
                              {formatDateThai(r.reservationDate)} |{" "}
                              {r.reservationTime} {t("น.")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {isUpcoming && (
                            <span className="px-3 py-1 rounded-full text-xs font-medium bg-warn-soft text-body">
                              {getDaysLabel(r.reservationDate)}
                            </span>
                          )}
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${config.badge}`}
                          >
                            {t(STATUS_LABEL[r.status] ?? r.status)}
                          </span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-muted">
                              👤 {r.customerName} | 📞 {r.customerPhone}
                            </p>
                            <p className="text-sm text-muted mt-1">
                              {t("👥 จำนวนคน:")}{" "}
                              <span className="font-medium text-body">
                                {r.partySize} {t("ท่าน")}
                              </span>
                            </p>
                            {r.note && (
                              <p className="text-sm text-muted mt-1">
                                {t("📝 หมายเหตุ:")} {r.note}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-muted mb-0.5">
                              {t("หมายเลขโต๊ะ")}
                            </p>
                            <p className="text-2xl font-bold text-ink">
                              {r.tableNo}
                            </p>
                          </div>
                        </div>

                        {/* Actions */}
                        {(r.status === "pending" ||
                          r.status === "confirmed") && (
                          <div className="flex mt-4 pt-4 border-t border-line">
                            <button
                              onClick={() =>
                                handleCancel(r.id, r.reservationCode)
                              }
                              className="w-full px-4 py-2 bg-danger-soft text-error rounded-lg hover:bg-danger-line transition-colors text-sm font-medium flex items-center justify-center gap-2"
                            >
                              {t("❌ ยกเลิกการจอง")}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
