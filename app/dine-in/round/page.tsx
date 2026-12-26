"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, ButtonLink, Dialog, Skeleton, SkeletonRegion } from "@/components/ds";
import RoundPanel from "@/components/dinein/RoundPanel";
import SentRounds from "@/components/dinein/SentRounds";
import { useDineSession } from "@/components/dinein/useDineSession";
import { useRoundCart } from "@/components/dinein/useRoundCart";
import PageHeader from "@/components/layout/PageHeader";
import { DINING_SESSION_CHANGED, useBuffetTimer } from "@/lib/diningSession";
import { notifyCartUpdated } from "@/lib/cart";
import { dineTypeLabel, sendRound, UnauthorizedError } from "@/lib/dineIn";
import { t } from "@/lib/i18n";
import { useMenuHref } from "@/lib/menuHref";

/** ข้อความยืนยันหลังส่งรอบ แสดงค้างไว้กี่มิลลิวินาที */
const TOAST_MS = 2600;

/**
 * ตะกร้าทานที่ร้าน = "รอบ" ที่กำลังสั่ง — แก้จำนวน ใส่หมายเหตุถึงครัว แล้วส่งเข้าครัวทีละรอบ
 *
 * หน้าตาแบบเดียวกับตะกร้าออนไลน์ (/cart) · เลือกเมนูที่ /dine-in · จ่ายเงินทีหลังที่ /dine-in/bill
 * รายการ ราคา เวลาบุฟเฟต์ และ stock ตัดสินที่ backend (ตะกร้า cart_mode = dinein)
 */
export default function DineInCartPage() {
  const session = useDineSession();
  const { branchId, tableNo, dineType, pax, rounds, toLogin } = session;
  const buffet = dineType === "buffet";
  const timer = useBuffetTimer(buffet, tableNo);
  const closed = timer?.expired ?? false;
  const round = useRoundCart(toLogin);
  const menuHref = useMenuHref();

  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [toast, setToast] = useState("");
  // กล่องถามยืนยันก่อนทำสิ่งที่ย้อนไม่ได้ (เอารายการออก / ล้างรอบ / ส่งเข้าครัว)
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const closeConfirm = useCallback(() => setConfirm(null), []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  const roundNo = rounds.length + 1;
  const loading = !round.loaded || !session.roundsLoaded;

  const onQuantity = (item: Parameters<typeof round.setQuantity>[0], quantity: number) => {
    setSendError("");
    void round.setQuantity(item, quantity);
  };

  const confirmAction = () => {
    if (!confirm) return;
    setConfirm(null);
    setSendError("");
    if (confirm.kind === "item") void round.remove(confirm.item);
    else if (confirm.kind === "all") void round.clearAll();
    else void send();
  };

  const send = async () => {
    if (sending || closed || round.items.length === 0) return;
    setSending(true);
    setSendError("");
    try {
      const result = await sendRound(branchId, tableNo, dineType, note);
      if (result.ok) {
        setNote("");
        setToast(t("ส่งรอบที่ {roundNo} เข้าครัวแล้ว · สั่งเพิ่มได้เลย", { roundNo: roundNo }));
      } else {
        setSendError(result.message);
      }
    } catch (e) {
      if (e instanceof UnauthorizedError) return toLogin();
      setSendError(t("เชื่อมต่อ server ไม่ได้ กรุณาลองใหม่"));
    } finally {
      setSending(false);
      // ส่งสำเร็จ = เริ่มนับเวลาบุฟเฟต์ / ถูกปฏิเสธ = ราคา stock หรือเวลาอาจเปลี่ยน → โหลดใหม่
      window.dispatchEvent(new Event(DINING_SESSION_CHANGED));
      notifyCartUpdated();
      void round.reload();
      void session.reloadRounds();
    }
  };

  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      {toast && (
        <div
          role="status"
          className="fixed inset-x-4 top-20 z-[60] mx-auto max-w-md rounded-[18px] bg-success-soft px-4.5 py-3.5 font-semibold text-success-ink shadow-[0_8px_20px_rgba(31,26,22,0.12)] motion-safe:animate-rise"
        >
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-[1240px] px-5 pt-8 pb-10 sm:px-6 lg:pt-14 lg:pb-24">
        <PageHeader
          className="mb-5 lg:mb-10"
          title={t("ตะกร้า")}
          sub={tableNo ? t("โต๊ะ {tableNo} · {type} · รอบที่ {roundNo}", { tableNo: tableNo, type: dineTypeLabel(dineType, pax), roundNo: roundNo }) : undefined}
        />

        {loading ? (
          <SkeletonRegion className="flex flex-col gap-3 rounded-[28px] border border-line bg-white p-6">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
            <Skeleton className="mt-2 h-12 rounded-full" />
          </SkeletonRegion>
        ) : round.items.length === 0 ? (
          <div className="flex flex-col gap-6">
            <div className="rounded-[28px] border-[1.5px] border-dashed border-line-strong px-6 py-16 text-center">
              <p className="m-0 mb-2 font-display text-[28px] font-bold">{t("ตะกร้ายังว่างอยู่")}</p>
              <p className="m-0 mb-5 text-[15px] text-muted">{t("เลือกเมนูแล้วกด + เพื่อใส่ในรอบที่ {roundNo}", { roundNo: roundNo })}</p>
              <ButtonLink href={menuHref} size="lg">
                {t("เลือกเมนู")}
              </ButtonLink>
            </div>
            <SentRounds rounds={rounds} />
          </div>
        ) : (
          <div className="flex flex-wrap items-start gap-8 lg:gap-10">
            <div className="min-w-0 flex-[999_1_560px]">
              <RoundPanel
                roundNo={roundNo}
                items={round.items}
                subtotal={round.subtotal}
                buffet={buffet}
                closed={closed}
                note={note}
                onNoteChange={setNote}
                busy={round.busy || sending}
                sending={sending}
                error={sendError || round.error}
                onQuantity={onQuantity}
                onRemove={(item) => setConfirm({ kind: "item", item })}
                onClearAll={() => setConfirm({ kind: "all" })}
                onSend={() => setConfirm({ kind: "send" })}
              />
            </div>
            <aside className="flex w-full min-w-0 flex-col gap-3.5 lg:sticky lg:top-24 lg:w-auto lg:flex-[1_1_340px]" aria-label={t("รอบที่ส่งแล้ว")}>
              <ButtonLink href={menuHref} variant="secondary" block>
                {t("+ เลือกเมนูเพิ่ม")}
              </ButtonLink>
              <SentRounds rounds={rounds} />
            </aside>
          </div>
        )}
      </main>

      <Dialog
        open={confirm !== null}
        onClose={closeConfirm}
        title={confirmText(confirm, roundNo).title}
        footer={
          <>
            <Button variant="secondary" onClick={closeConfirm}>
              {t("ยังก่อน")}
            </Button>
            <Button variant={confirm?.kind === "send" ? "primary" : "dangerSolid"} onClick={confirmAction}>
              {confirmText(confirm, roundNo).action}
            </Button>
          </>
        }
      >
        <p className="m-0 text-[15px] text-subtle">{confirmText(confirm, roundNo, round.items.reduce((n, i) => n + i.quantity, 0)).body}</p>
      </Dialog>
    </div>
  );
}

type RoundItem = ReturnType<typeof useRoundCart>["items"][number];

type Confirm = { kind: "item"; item: RoundItem } | { kind: "all" } | { kind: "send" };

/** ข้อความในกล่องถามยืนยันของแต่ละการกระทำ */
function confirmText(confirm: Confirm | null, roundNo: number, count = 0) {
  if (confirm?.kind === "send") {
    return {
      title: t("ส่งรอบที่ {roundNo} เข้าครัว?", { roundNo }),
      body: t("{count} รายการจะถูกส่งให้ครัวเริ่มทำทันที ส่งแล้วแก้ไขหรือเอาออกเองไม่ได้", { count }),
      action: t("ส่งเข้าครัว"),
    };
  }
  if (confirm?.kind === "item") {
    return {
      title: t("เอาออกจากรอบนี้?"),
      body: t("{name} จะถูกเอาออกจากรอบที่ยังไม่ได้ส่ง", { name: confirm.item.productName }),
      action: t("เอาออก"),
    };
  }
  return {
    title: t("ล้างรายการในรอบนี้?"),
    body: t("ทุกรายการที่ยังไม่ได้ส่งเข้าครัวจะถูกเอาออก (รอบที่ส่งไปแล้วไม่ถูกแตะ)"),
    action: t("ล้างทั้งหมด"),
  };
}
