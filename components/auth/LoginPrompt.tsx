"use client";

import { useCallback, useState } from "react";
import { Button, ButtonLink, Dialog } from "@/components/ds";
import { loginHref } from "@/lib/loginRedirect";
import { t } from "@/lib/i18n";

/**
 * ถามก่อนพาไปหน้าเข้าสู่ระบบ — แทนการเด้งไป /login เฉย ๆ ตอนลูกค้ายังไม่ล็อกอินแล้วกดสิ่งที่ต้องใช้บัญชี
 * บอกเหตุผล ให้เลือก "ยังก่อน" ได้ และเข้าสู่ระบบเสร็จแล้วพากลับมาหน้าเดิม
 *
 * ใช้: const login = useLoginPrompt(); … if (!token) return login.ask(t("…")); … แล้ววาง {login.dialog}
 */
export function useLoginPrompt() {
  const [prompt, setPrompt] = useState<{ reason: string; next: string } | null>(null);
  const close = useCallback(() => setPrompt(null), []);
  /** เปิดกล่องถาม — จำหน้าปัจจุบันไว้เป็นที่กลับหลังเข้าสู่ระบบ */
  const ask = useCallback(
    (reason: string) => setPrompt({ reason, next: window.location.pathname + window.location.search }),
    [],
  );

  const dialog = (
    <Dialog
      open={prompt !== null}
      onClose={close}
      title={t("เข้าสู่ระบบก่อน")}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            {t("ยังก่อน")}
          </Button>
          <ButtonLink href={loginHref(prompt?.next)}>{t("เข้าสู่ระบบ")}</ButtonLink>
        </>
      }
    >
      <p className="m-0 text-[15px] text-subtle">{prompt?.reason}</p>
      <p className="m-0 text-sm text-muted">{t("เข้าสู่ระบบเสร็จแล้ว ระบบจะพากลับมาหน้านี้ให้")}</p>
    </Dialog>
  );

  return { ask, dialog };
}
