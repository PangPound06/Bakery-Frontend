"use client";

import { useState, useEffect, useCallback } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Swal from "sweetalert2";
import { t } from "@/lib/i18n";

interface Profile {
  id: number;
  userId: number;
  fullname: string;
  email: string;
  phone: string;
  address: string;
  profileImage: string;
}

// ✅ Helper: ดึง token จาก localStorage
const getToken = () => localStorage.getItem("token") || "";

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    fullname: "",
    phone: "",
    address: "",
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  // ✅ ใช้ /me แทน /{userId} — ไม่ต้องส่ง userId ใน URL
  const fetchProfile = useCallback(async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/profile/me`,
        {
          headers: { Authorization: `Bearer ${getToken()}` },
        },
      );
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.profile) {
          setProfile(data.profile);
          setFormData({
            fullname: data.profile.fullname || "",
            phone: data.profile.phone || "",
            address: data.profile.address || "",
          });
        }
      }
    } catch (err) {
      console.error("Error fetching profile:", err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    fetchProfile();
  }, [router, fetchProfile]);


  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/profile/me`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify(formData),
        },
      );
      const data = await response.json();
      if (data.success) {
        setProfile(data.profile);
        // sync localStorage
        const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
        const updatedUser = { ...currentUser, fullname: formData.fullname };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("userStatusChanged"));
        setIsEditing(false);
        setSuccess(t("บันทึกข้อมูลสำเร็จ"));
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.message || t("เกิดข้อผิดพลาด"));
      }
    } catch {
      setError(t("ไม่สามารถบันทึกข้อมูลได้"));
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const fd = new FormData();
    fd.append("file", file);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/profile/me/image`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${getToken()}` },
          body: fd,
        },
      );
      const data = await res.json();
      if (data.success) {
        setProfile((prev) =>
          prev ? { ...prev, profileImage: data.url } : prev,
        );
        const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
        const updatedUser = { ...currentUser, profileImage: data.url };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("userStatusChanged"));
        Swal.fire({
          icon: "success",
          title: t("อัพโหลดรูปภาพสำเร็จ"),
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          icon: "error",
          title: t("อัพโหลดไม่สำเร็จ"),
          text: data.message,
          confirmButtonColor: "#a84a0e",
        });
      }
    } catch {
      Swal.fire({
        icon: "error",
        title: t("เกิดข้อผิดพลาด"),
        text: t("ไม่สามารถอัพโหลดรูปภาพได้"),
        confirmButtonColor: "#a84a0e",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDeleteImage = async () => {
    const result = await Swal.fire({
      icon: "warning",
      title: t("ลบรูปภาพโปรไฟล์?"),
      showCancelButton: true,
      confirmButtonColor: "#b3261e",
      cancelButtonColor: "#6b5e52",
      confirmButtonText: t("ลบ"),
      cancelButtonText: t("ยกเลิก"),
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/profile/me/image`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${getToken()}` },
        },
      );
      const data = await res.json();
      if (data.success) {
        setProfile((prev) => (prev ? { ...prev, profileImage: "" } : prev));
        const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
        localStorage.setItem(
          "user",
          JSON.stringify({ ...currentUser, profileImage: "" }),
        );
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("userStatusChanged"));
        Swal.fire({
          icon: "success",
          title: t("ลบรูปภาพสำเร็จ"),
          timer: 1500,
          showConfirmButton: false,
        });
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
        title: t("เกิดข้อผิดพลาด"),
        text: t("ไม่สามารถลบรูปภาพได้"),
        confirmButtonColor: "#a84a0e",
      });
    }
  };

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
        <PageHeader className="mb-5 sm:mb-8" title={t("ข้อมูลส่วนตัว")} backHref="/user" backLabel={t("กลับไปหน้าบัญชี")} />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="hidden md:block md:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-4">
              <nav className="space-y-2">
                <Link
                  href="/user/profile"
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-warn-soft text-body font-medium"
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
                  className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-sand text-body"
                >
                  <span>⚙️</span> {t("ตั้งค่า")}
                </Link>
              </nav>
            </div>
          </div>

          {/* Main */}
          <div className="md:col-span-3">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              {success && (
                <div className="mb-4 bg-success-soft border border-success-soft text-success px-4 py-3 rounded-lg">
                  ✅ {success}
                </div>
              )}
              {error && (
                <div className="mb-4 bg-danger-soft border border-danger-line text-danger px-4 py-3 rounded-lg">
                  ⚠️ {error}
                </div>
              )}

              {/* Avatar */}
              <div className="flex items-center gap-4 mb-6 pb-6 border-b">
                <div className="relative w-20 h-20 flex-shrink-0">
                  <div className="w-20 h-20 bg-brick   rounded-full flex items-center justify-center text-white text-3xl font-bold overflow-hidden">
                    {profile?.profileImage ? (
                      <img
                        src={profile.profileImage}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      formData.fullname?.charAt(0)?.toUpperCase() || "U"
                    )}
                  </div>
                  <label className="absolute bottom-0 right-0 w-7 h-7 bg-brick hover:bg-brick-hover rounded-full flex items-center justify-center cursor-pointer shadow-md transition-colors">
                    <span className="text-white text-xs">📷</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  {profile?.profileImage && (
                    <button
                      onClick={handleDeleteImage}
                      className="absolute top-0 right-0 w-5 h-5 bg-error hover:bg-error rounded-full flex items-center justify-center shadow-md transition-colors"
                    >
                      <span className="text-white text-xs">✕</span>
                    </button>
                  )}
                  {uploadingImage && (
                    <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold text-body break-words">
                    {formData.fullname || t("ผู้ใช้")}
                  </h2>
                  <p className="text-muted truncate">{profile?.email}</p>
                </div>
                <button
                  onClick={() => {
                    if (isEditing)
                      setFormData({
                        fullname: profile?.fullname || "",
                        phone: profile?.phone || "",
                        address: profile?.address || "",
                      });
                    setIsEditing(!isEditing);
                  }}
                  className="flex-shrink-0 self-start px-3 py-2 text-sm text-brick hover:bg-warn-bg rounded-lg transition-colors whitespace-nowrap"
                >
                  {isEditing ? t("ยกเลิก") : t("✏️ แก้ไข")}
                </button>
              </div>

              {/* Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-body mb-1">
                    {t("ชื่อ-นามสกุล")}
                  </label>
                  <input
                    type="text"
                    value={formData.fullname}
                    onChange={(e) =>
                      setFormData({ ...formData, fullname: e.target.value })
                    }
                    disabled={!isEditing}
                    className={`w-full px-4 py-3 border rounded-lg transition-colors ${isEditing ? "border-line-strong focus:ring-2 focus:ring-brick focus:outline-none" : "border-line bg-sand"}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-body mb-1">
                    {t("อีเมล")}
                  </label>
                  <input
                    type="email"
                    value={profile?.email || ""}
                    disabled
                    className="w-full px-4 py-3 border border-line bg-sand rounded-lg text-muted"
                  />
                  <p className="text-xs text-muted mt-1">
                    {t("ไม่สามารถเปลี่ยนอีเมลได้")}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-body mb-1">
                    {t("เบอร์โทรศัพท์")}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        phone: e.target.value.replace(/[^0-9]/g, ""),
                      })
                    }
                    disabled={!isEditing}
                    placeholder="0812345678"
                    maxLength={20}
                    className={`w-full px-4 py-3 border rounded-lg transition-colors ${isEditing ? "border-line-strong focus:ring-2 focus:ring-brick focus:outline-none" : "border-line bg-sand"}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-body mb-1">
                    {t("ที่อยู่")}
                  </label>
                  <textarea
                    value={formData.address}
                    onChange={(e) =>
                      setFormData({ ...formData, address: e.target.value })
                    }
                    disabled={!isEditing}
                    rows={3}
                    placeholder={t("บ้านเลขที่ ซอย ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์")}
                    className={`w-full px-4 py-3 border rounded-lg transition-colors ${isEditing ? "border-line-strong focus:ring-2 focus:ring-brick focus:outline-none" : "border-line bg-sand"}`}
                  />
                </div>

                {isEditing && (
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setFormData({
                          fullname: profile?.fullname || "",
                          phone: profile?.phone || "",
                          address: profile?.address || "",
                        });
                      }}
                      className="flex-1 px-4 py-3 border border-line-strong text-body rounded-lg hover:bg-sand"
                    >
                      {t("ยกเลิก")}
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex-1 px-4 py-3 bg-brick text-white rounded-full hover:bg-brick-hover disabled:opacity-50 font-medium"
                    >
                      {saving ? t("กำลังบันทึก...") : t("💾 บันทึกข้อมูล")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}