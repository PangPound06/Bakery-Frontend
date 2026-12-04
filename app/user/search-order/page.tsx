"use client";

import { useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import Link from "next/link";
import { authHeaders } from "@/lib/auth";
import { paymentMethodLabel, paymentStatusBadge } from "@/lib/payment";
import { t, dateLocale, tIn } from "@/lib/i18n";

interface OrderItem {
  id?: number;
  productName: string;
  price: number;
  quantity: number;
  selectedOption?: string | null;
}

interface Order {
  id: number;
  ordCode?: string;
  email: string;
  subtotal: number;
  shipping: number;
  total: number;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  createdAt: string;
  receiverName: string;
  receiverPhone: string;
  /** null = ไม่ใช่เจ้าของ order — backend ซ่อนที่อยู่ไว้ */
  receiverAddress: string | null;
  note?: string;
}

const formatPrice = (price: number) =>
  price.toLocaleString(dateLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// ✅ ใช้แค่ isPoundOption เพื่อแสดง badge — Backend แปลง quantity ให้แล้ว
const isPoundOption = (opt?: string | null) => opt?.includes("ปอนด์") ?? false;

export default function SearchOrderPage() {
  const [searchInput, setSearchInput] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async () => {
    if (!searchInput.trim()) {
      setError(t("กรุณากรอกหมายเลขคำสั่งซื้อ"));
      return;
    }
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      // ส่ง token ไปด้วยถ้า login อยู่ — เจ้าของ order จะเห็นที่อยู่/เบอร์เต็ม คนอื่นเห็นแค่สถานะ
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/orders/search/${encodeURIComponent(searchInput.trim())}`,
        { headers: authHeaders() },
      );
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        setItems(data.items || []);
      } else setError(data.message || t("ไม่พบคำสั่งซื้อ"));
    } catch {
      setError(t("เกิดข้อผิดพลาด กรุณาลองใหม่"));
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return {
          text: t("รอดำเนินการ"),
          bg: "bg-warn-soft text-body",
          icon: "⏳",
        };
      case "confirmed":
        return {
          text: t("ยืนยันแล้ว"),
          bg: "bg-new-soft text-new-ink",
          icon: "✅",
        };
      case "preparing":
        return {
          text: t("กำลังเตรียม"),
          bg: "bg-new-soft text-new-ink",
          icon: "👨‍🍳",
        };
      case "shipping":
        return {
          text: t("กำลังจัดส่ง"),
          bg: "bg-new-soft text-new-ink",
          icon: "🚚",
        };
      case "delivered":
        return {
          text: t("จัดส่งแล้ว"),
          bg: "bg-success-soft text-success",
          icon: "📦",
        };
      case "cancelled":
        return { text: t("ยกเลิก"), bg: "bg-danger-soft text-danger", icon: "❌" };
      default:
        return { text: status, bg: "bg-sand text-body", icon: "📋" };
    }
  };

  const formatDate = (dateStr: string) => {
    const dateObj = new Date(dateStr);

    // 1. ดึงเฉพาะส่วนวันที่ (ที่ทำงานได้ตรงเวลา)
    const datePart = dateObj.toLocaleString(dateLocale(), {
      day: "2-digit", // หรือ "numeric" ตามต้องการ
      month: "short",
      year: "numeric",
      timeZone: "Asia/Bangkok",
    });

    // 2. ดึงเฉพาะส่วนเวลา (ที่ทำงานได้ตรงเวลา)
    const timePart = dateObj.toLocaleString(dateLocale(), {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Bangkok",
    });

    // 3. นำมาต่อกัน
    return `${datePart} ${timePart}`;
  };

  const ordCode = order
    ? order.ordCode ||
      `ORD${String((order.id * 104729) % 1000000).padStart(6, "0")}${order.id}`
    : "";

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
        <PageHeader className="mb-5 sm:mb-8" title={t("ค้นหาคำสั่งซื้อ")} backHref="/user" backLabel={t("กลับไปหน้าบัญชี")} />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Sidebar */}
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
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-warn-soft text-body font-medium"
                >
                  <span>🔍</span> {t("ค้นหาคำสั่งซื้อ")}
                </Link>
                <Link
                  href="/user/reservations"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-sand text-body"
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

          <div className="md:col-span-3 space-y-4">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <label className="block text-sm font-medium text-body mb-2">
                {t("กรอกหมายเลขคำสั่งซื้อ")}
              </label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  placeholder={t("เช่น ORD123456789")}
                  className="flex-1 px-4 py-3 bg-warn-bg border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-brick text-ink placeholder-faint"
                />
                <button
                  onClick={handleSearch}
                  disabled={loading}
                  className="px-6 py-3 bg-brick hover:bg-brick-hover text-white rounded-full font-medium transition-all disabled:opacity-50"
                >
                  {loading ? "⏳" : t("ค้นหา")}
                </button>
              </div>
              {error && <p className="text-error text-sm mt-2">⚠️ {error}</p>}
            </div>

            {order && (
              <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                <div className="flex items-center justify-between p-5 bg-brick">
                  <h2 className="text-lg font-bold text-white">
                    {t("📋 คำสั่งซื้อ #")}{ordCode}
                  </h2>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(order.orderStatus).bg}`}
                  >
                    {getStatusBadge(order.orderStatus).icon}{" "}
                    {getStatusBadge(order.orderStatus).text}
                  </span>
                </div>

                <div className="p-6 space-y-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted">{t("วันที่สั่งซื้อ")}</span>
                    <span className="font-medium text-body">
                      {formatDate(order.createdAt)}
                    </span>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-body mb-3">
                      {t("🛒 รายการสินค้า")}
                    </p>
                    <div className="space-y-2">
                      {items.map((item, i) => {
                        const isPound = isPoundOption(item.selectedOption);
                        // ✅ ใช้ item.quantity ตรงๆ — Backend แปลงให้แล้ว
                        const displayTotal = item.price * item.quantity;
                        return (
                          <div
                            key={i}
                            className="flex items-center justify-between p-3 bg-warn-bg rounded-lg"
                          >
                            <div>
                              <p className="font-medium text-body">
                                {item.productName}
                              </p>
                              {item.selectedOption && (
                                <span className="inline-block px-2 py-0.5 bg-new-soft text-new-ink text-xs rounded-full mt-0.5">
                                  {item.selectedOption}
                                </span>
                              )}
                              <p className="text-xs text-muted mt-0.5">
                                {t("฿")}{formatPrice(item.price)} × {item.quantity}{" "}
                                {isPound ? tIn("หน่วย", "ออเดอร์") : t("ชิ้น")}
                              </p>
                            </div>
                            <p className="font-semibold text-brick">
                              {t("฿")}{formatPrice(displayTotal)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t pt-4 space-y-2">
                    <div className="flex justify-between text-sm text-ink">
                      <span>{t("ยอดรวมสินค้า")}</span>
                      <span>{t("฿")}{formatPrice(order.subtotal ?? order.total)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-ink">
                      <span>{t("ค่าจัดส่ง")}</span>
                      <span
                        className={
                          order.shipping > 0 ? "text-error" : "text-ok"
                        }
                      >
                        {order.shipping > 0
                          ? t("฿{v0}", { v0: order.shipping.toLocaleString() })
                          : t("ฟรี")}
                      </span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t pt-2">
                      <span className="text-ink">{t("ยอดรวมทั้งหมด")}</span>
                      <span className="text-brick">
                        {t("฿")}{formatPrice(order.total)}
                      </span>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <p className="text-sm font-semibold text-body mb-2">
                      {t("💰 การชำระเงิน")}
                    </p>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted">{t("วิธีชำระเงิน")}</span>
                      <span>{paymentMethodLabel(order.paymentMethod)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-1">
                      <span className="text-muted">{t("สถานะ")}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${paymentStatusBadge(order.paymentStatus).className}`}
                      >
                        {paymentStatusBadge(order.paymentStatus).text}
                      </span>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <p className="text-sm font-semibold text-body mb-2">
                      {t("📦 ข้อมูลการจัดส่ง")}
                    </p>
                    <div className="bg-sand rounded-lg p-3 space-y-1 text-sm">
                      <p>
                        <span className="text-muted">{t("ชื่อผู้รับ:")}</span>{" "}
                        <span className="font-medium">
                          {order.receiverName}
                        </span>
                      </p>
                      <p>
                        <span className="text-muted">{t("เบอร์โทร:")}</span>{" "}
                        <span className="font-medium">
                          {order.receiverPhone}
                        </span>
                      </p>
                      <p>
                        <span className="text-muted">{t("ที่อยู่:")}</span>{" "}
                        <span className="font-medium">
                          {order.receiverAddress ?? t("แสดงเฉพาะเจ้าของคำสั่งซื้อที่เข้าสู่ระบบ")}
                        </span>
                      </p>
                      {order.note && (
                        <p>
                          <span className="text-muted">{t("หมายเหตุ:")}</span>{" "}
                          <span className="font-medium">{order.note}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
