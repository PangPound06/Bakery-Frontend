"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { t } from "@/lib/i18n";

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    acceptTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (
      !formData.fullName ||
      !formData.email ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError(t("กรุณากรอกข้อมูลให้ครบถ้วน"));
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError(t("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"));
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError(t("รหัสผ่านไม่ตรงกัน"));
      setLoading(false);
      return;
    }

    if (!formData.acceptTerms) {
      setError(t("กรุณายอมรับข้อกำหนดและเงื่อนไข"));
      setLoading(false);
      return;
    }

    if (formData.email.toLowerCase().endsWith("@empbakery.com")) {
      Swal.fire({
        icon: "error",
        title: t("ไม่สามารถสมัครได้"),
        text: t("อีเมล @empbakery.com สงวนไว้สำหรับพนักงานเท่านั้น"),
        confirmButtonColor: "#a84a0e",
      });
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/register`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullname: formData.fullName,
            email: formData.email,
            password: formData.password,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || t("เกิดข้อผิดพลาดในการสมัครสมาชิก"));
      }

      await Swal.fire({
        title: t("สมัครสมาชิกสำเร็จ!"),
        text: t("ยินดีต้อนรับสู่ Pound Bakery 🎉"),
        icon: "success",
        confirmButtonColor: "#a84a0e",
        timer: 2000,
        showConfirmButton: false,
      });

      router.push("/login");
    } catch (err) {
      console.error("Register error:", err);
      setError(
        err instanceof Error && err.message
          ? err.message
          : t("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง"),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream   flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-2xl p-8 sm:p-10">
          <div className="text-center mb-8">
            <Link href="/" className="inline-block">
              <h1 className="text-4xl font-bold text-brick mb-2">
                🧁 Pound Bakery
              </h1>
            </Link>
            <h2 className="text-2xl font-semibold text-body mb-2">
              {t("สมัครสมาชิก")}
            </h2>
            <p className="text-ink text-sm">
              {t("สร้างบัญชีใหม่เพื่อเริ่มต้นใช้งาน")}
            </p>
          </div>

          {error && (
            <div className="mb-6 bg-danger-soft border border-danger-line text-error px-4 py-3 rounded-lg text-sm">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="fullName"
                className="block text-sm font-medium text-body mb-2"
              >
                Name-Surname
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                value={formData.fullName}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-line-strong rounded-lg focus:ring-2 focus:ring-brick focus:border-brick transition-colors"
                placeholder={t("สมชาย ใจดี")}
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-body mb-2"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-line-strong rounded-lg focus:ring-2 focus:ring-brick focus:border-brick transition-colors"
                placeholder="example@email.com"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-body mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-line-strong rounded-lg focus:ring-2 focus:ring-brick focus:border-brick transition-colors pr-12"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-body"
                >
                  {showPassword ? "👁️" : "👁️‍🗨️"}
                </button>
              </div>
              <p className="mt-1 text-xs text-muted">
                {t("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร")}
              </p>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-body mb-2"
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-line-strong rounded-lg focus:ring-2 focus:ring-brick focus:border-brick transition-colors pr-12"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-body"
                >
                  {showConfirmPassword ? "👁️" : "👁️‍🗨️"}
                </button>
              </div>
            </div>

            <div className="flex items-start">
              <input
                id="acceptTerms"
                name="acceptTerms"
                type="checkbox"
                checked={formData.acceptTerms}
                onChange={handleChange}
                className="w-4 h-4 text-brick border-line-strong rounded focus:ring-brick mt-1"
              />
              <label
                htmlFor="acceptTerms"
                className="ml-2 text-sm text-ink"
              >
                {t("ฉันยอมรับ")}{" "}
                <Link
                  href="/terms"
                  className="text-brick hover:text-body font-medium"
                >
                  {t("ข้อกำหนดและเงื่อนไข")}
                </Link>{" "}
                {t("และ")}{" "}
                <Link
                  href="/privacy"
                  className="text-brick hover:text-body font-medium"
                >
                  {t("นโยบายความเป็นส่วนตัว")}
                </Link>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full bg-brick hover:bg-brick-hover text-white font-semibold py-3 px-4 rounded-full transition-all duration-200 ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              {loading ? t("🔄 กำลังสมัครสมาชิก...") : t("✨ สมัครสมาชิก")}
            </button>
          </form>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-ink hover:text-body text-sm font-medium"
          >
            {t("← กลับหน้าหลัก")}
          </Link>
        </div>
      </div>
    </div>
  );
}
