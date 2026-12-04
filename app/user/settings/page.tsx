"use client";

import { useState, useEffect } from "react";
import PageHeader from "@/components/layout/PageHeader";
import LanguagePicker from "@/components/ui/LanguagePicker";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Swal from "sweetalert2";
import { t } from "@/lib/i18n";

/** ข้อมูลผู้ใช้ที่หน้า login เก็บไว้ใน localStorage("user") */
interface StoredUser {
  id?: number;
  userId?: number;
  email?: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }
    const userData = JSON.parse(localStorage.getItem("user") || "{}");
    setUser(userData);
  }, [router]);

  const handleChangePassword = async () => {
    setError("");

    if (
      !passwordData.currentPassword ||
      !passwordData.newPassword ||
      !passwordData.confirmPassword
    ) {
      setError(t("กรุณากรอกข้อมูลให้ครบถ้วน"));
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setError(t("รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร"));
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError(t("รหัสผ่านใหม่ไม่ตรงกัน"));
      return;
    }
    if (passwordData.currentPassword === passwordData.newPassword) {
      setError(t("รหัสผ่านใหม่ต้องไม่เหมือนรหัสผ่านปัจจุบัน"));
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/user/${user?.userId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentPassword: passwordData.currentPassword,
            password: passwordData.newPassword,
          }),
        },
      );
      const data = await response.json();
      if (data.success) {
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        await Swal.fire({
          title: t("เปลี่ยนรหัสผ่านสำเร็จ!"),
          icon: "success",
          confirmButtonColor: "#a84a0e",
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        setError(data.message || t("เกิดข้อผิดพลาด"));
      }
    } catch {
      setError(t("ไม่สามารถเชื่อมต่อ Server ได้"));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: t("ออกจากระบบ?"),
      text: t("ต้องการออกจากระบบใช่หรือไม่?"),
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#a84a0e",
      cancelButtonColor: "#6b5e52",
      confirmButtonText: t("ออกจากระบบ"),
      cancelButtonText: t("ยกเลิก"),
    });
    if (!result.isConfirmed) return;

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userType");
    window.dispatchEvent(new Event("userStatusChanged"));

    await Swal.fire({
      title: t("ออกจากระบบสำเร็จ!"),
      icon: "success",
      confirmButtonColor: "#a84a0e",
      timer: 1500,
      showConfirmButton: false,
    });
    router.push("/");
  };

  const handleDeleteAccount = async () => {
    // Step 1: confirm แรก
    const result1 = await Swal.fire({
      title: t("ลบบัญชี?"),
      text: t("คุณแน่ใจหรือไม่ที่จะลบบัญชี? การดำเนินการนี้ไม่สามารถยกเลิกได้!"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#b3261e",
      cancelButtonColor: "#6b5e52",
      confirmButtonText: t("ใช่ ลบบัญชี"),
      cancelButtonText: t("ยกเลิก"),
    });
    if (!result1.isConfirmed) return;

    // Step 2: confirm ยืนยันอีกครั้ง
    const result2 = await Swal.fire({
      title: t("ยืนยันอีกครั้ง"),
      text: t("ลบบัญชีถาวร? ข้อมูลทั้งหมดจะหายไป"),
      icon: "error",
      showCancelButton: true,
      confirmButtonColor: "#b3261e",
      cancelButtonColor: "#6b5e52",
      confirmButtonText: t("ยืนยัน ลบถาวร"),
      cancelButtonText: t("ยกเลิก"),
    });
    if (!result2.isConfirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/user/${user?.id || user?.userId}`,
        { method: "DELETE", headers: { Authorization: `Bearer ${token}` } },
      );
      const data = await response.json();
      if (data.success) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("userType");
        localStorage.removeItem("userSettings");
        window.dispatchEvent(new Event("userStatusChanged"));

        await Swal.fire({
          title: t("ลบบัญชีสำเร็จ"),
          icon: "success",
          confirmButtonColor: "#a84a0e",
          timer: 2000,
          showConfirmButton: false,
        });
        router.push("/");
      } else {
        await Swal.fire({
          title: t("เกิดข้อผิดพลาด"),
          text: data.message || t("ไม่สามารถลบบัญชีได้"),
          icon: "error",
          confirmButtonColor: "#a84a0e",
        });
      }
    } catch {
      await Swal.fire({
        title: t("เกิดข้อผิดพลาด"),
        text: t("ไม่สามารถเชื่อมต่อ Server ได้"),
        icon: "error",
        confirmButtonColor: "#a84a0e",
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-warn-bg flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brick border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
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
        <PageHeader className="mb-5 sm:mb-8" title={t("ตั้งค่า")} backHref="/user" backLabel={t("กลับไปหน้าบัญชี")} />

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
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-sand text-body"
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
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-warn-soft text-body font-medium"
                >
                  <span>⚙️</span> {t("ตั้งค่า")}
                </Link>
              </nav>
            </div>
          </div>

          {/* Main */}
          <div className="md:col-span-3 space-y-6">
            <LanguagePicker />

            {error && (
              <div className="bg-danger-soft border border-danger-line text-error px-4 py-3 rounded-lg">
                ⚠️ {error}
              </div>
            )}

            {/* Change Password */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-body mb-4 flex items-center gap-2">
                {t("🔐 เปลี่ยนรหัสผ่าน")}
              </h2>
              <div className="space-y-4">
                {[
                  {
                    label: t("รหัสผ่านปัจจุบัน"),
                    key: "currentPassword",
                    showKey: "current",
                    placeholder: "••••••••",
                  },
                  {
                    label: t("รหัสผ่านใหม่"),
                    key: "newPassword",
                    showKey: "new",
                    placeholder: t("อย่างน้อย 6 ตัวอักษร"),
                  },
                  {
                    label: t("ยืนยันรหัสผ่านใหม่"),
                    key: "confirmPassword",
                    showKey: "confirm",
                    placeholder: t("กรอกรหัสผ่านใหม่อีกครั้ง"),
                  },
                ].map(({ label, key, showKey, placeholder }) => (
                  <div key={key}>
                    <label className="block text-sm font-medium text-body mb-1">
                      {label}
                    </label>
                    <div className="relative">
                      <input
                        type={
                          showPasswords[showKey as keyof typeof showPasswords]
                            ? "text"
                            : "password"
                        }
                        value={passwordData[key as keyof typeof passwordData]}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            [key]: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 border border-line-strong rounded-lg focus:ring-2 focus:ring-brick pr-12"
                        placeholder={placeholder}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords({
                            ...showPasswords,
                            [showKey]:
                              !showPasswords[
                                showKey as keyof typeof showPasswords
                              ],
                          })
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                      >
                        {showPasswords[showKey as keyof typeof showPasswords]
                          ? "👁️"
                          : "👁️‍🗨️"}
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={handleChangePassword}
                  disabled={loading}
                  className="px-6 py-3 bg-brick text-white rounded-lg hover:bg-brick-hover disabled:opacity-50"
                >
                  {loading ? t("กำลังบันทึก...") : t("💾 เปลี่ยนรหัสผ่าน")}
                </button>
              </div>
            </div>

            {/* Account Actions */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-body mb-4 flex items-center gap-2">
                {t("👤 บัญชี")}
              </h2>
              <div className="space-y-3">
                <button
                  onClick={handleLogout}
                  className="w-full px-6 py-3 border-2 border-brick text-brick rounded-lg hover:bg-warn-bg font-medium"
                >
                  {t("🚪 ออกจากระบบ")}
                </button>
                <button
                  onClick={handleDeleteAccount}
                  className="w-full px-6 py-3 border-2 border-danger-line text-error rounded-lg hover:bg-danger-soft font-medium"
                >
                  {t("🗑️ ลบบัญชี")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
