"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink, Dialog } from "@/components/ds";
import PageHeader from "@/components/layout/PageHeader";
import CartItemCard from "@/components/cart/CartItemCard";
import { shippingFeeFor } from "@/components/cart/cartUtils";
import { useCart } from "@/components/cart/useCart";
import { CART_PAGE, currentCartMode } from "@/lib/cart";
import { formatBaht } from "@/lib/dineIn";
import { useOrderMode } from "@/lib/useOrderMode";
import { useMenuHref } from "@/lib/menuHref";
import { loginHref } from "@/lib/loginRedirect";
import type { CartItem } from "@/types/cart";
import { t } from "@/lib/i18n";
import { CartSkeleton } from "@/components/skeletons";

/** ลบทีละรายการ หรือทั้งตะกร้า — ต้องยืนยันก่อน (ย้อนไม่ได้) */
type PendingRemoval = { kind: "item"; item: CartItem } | { kind: "all" };

/**
 * ตะกร้าสั่งออนไลน์ → ไปชำระเงินที่ /checkout (เลือกจัดส่ง / มารับที่ร้านในขั้นนั้น)
 *
 * ทานในร้านสั่งที่หน้า /dine-in — ลูกค้าที่อยู่โหมดทานในร้านถูกพาไปหน้านั้น
 * ยอดที่นี่เป็นแค่การแสดงผล ยอดจริง server คิดใหม่ตอนชำระเงิน
 */
export default function OnlineCartPage() {
  const router = useRouter();
  const mode = useOrderMode();
  const menuHref = useMenuHref();
  const { cart, loading, signedOut, busyId, error, updateQuantity, removeItem, clearAll } = useCart("online");
  const [pending, setPending] = useState<PendingRemoval | null>(null);

  // อยู่โหมดทานในร้าน → หน้าสั่งที่โต๊ะ (อ่าน localStorage ตรงๆ — รอบ hydrate hook ยังได้ค่าของ server)
  useEffect(() => {
    const current = currentCartMode();
    if (current !== "online") router.replace(CART_PAGE[current]);
  }, [mode, router]);

  const closeDialog = useCallback(() => setPending(null), []);

  const confirmRemoval = () => {
    if (!pending) return;
    if (pending.kind === "all") void clearAll();
    else void removeItem(pending.item.id);
    setPending(null);
  };

  if (loading) return <CartSkeleton />;

  // ยังไม่ได้เข้าสู่ระบบ — บอกเหตุผลแทนการเด้งไปหน้าเข้าสู่ระบบเฉย ๆ
  if (signedOut)
    return (
      <div className="min-h-screen bg-cream font-body text-ink">
        <main className="mx-auto max-w-[1240px] px-5 pt-8 pb-10 sm:px-6 lg:pt-14 lg:pb-24">
          <PageHeader className="mb-5 lg:mb-10" title={t("ตะกร้า")} />
          <div className="rounded-[28px] border-[1.5px] border-dashed border-line-strong px-6 py-16 text-center">
            <p className="m-0 mb-2 font-display text-[28px] font-bold">{t("เข้าสู่ระบบเพื่อดูตะกร้า")}</p>
            <p className="m-0 mb-5 text-[15px] text-muted">{t("ตะกร้าผูกกับบัญชีของคุณ เข้าสู่ระบบแล้วจะพากลับมาหน้านี้")}</p>
            <div className="mx-auto flex max-w-sm flex-col gap-2.5">
              <ButtonLink href={loginHref("/cart")} size="lg" block>
                {t("เข้าสู่ระบบ")}
              </ButtonLink>
              <ButtonLink href={menuHref} variant="secondary" block>
                {t("ดูเมนูก่อน")}
              </ButtonLink>
            </div>
          </div>
        </main>
      </div>
    );

  const items = cart?.items ?? [];
  const count = cart?.totalItems ?? 0;
  const subtotal = cart?.totalAmount ?? 0;
  const deliveryFee = shippingFeeFor(subtotal);

  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      <main className="mx-auto max-w-[1240px] px-5 pt-8 pb-10 sm:px-6 lg:pt-14 lg:pb-24">
        <PageHeader
          className="mb-5 lg:mb-10"
          title={t("ตะกร้า")}
          sub={t("{count} ชิ้น · เลือกจัดส่งหรือมารับที่ร้านได้ตอนชำระเงิน", { count: count })}
          right={
            items.length > 0 && (
              <Button variant="danger" size="sm" disabled={busyId !== null} onClick={() => setPending({ kind: "all" })}>
                {t("ล้างตะกร้า")}
              </Button>
            )
          }
        />

        {error && (
          <p role="alert" className="m-0 mb-5 rounded-2xl border border-danger-line bg-danger-soft px-4 py-3 text-danger">
            {error}
          </p>
        )}

        {items.length === 0 ? (
          <div className="rounded-[28px] border-[1.5px] border-dashed border-line-strong px-6 py-16 text-center">
            <p className="m-0 mb-4 font-display text-[28px] font-bold">{t("ตะกร้ายังว่างอยู่")}</p>
            <ButtonLink href={menuHref} size="lg">
              {t("เลือกซื้อสินค้า")}
            </ButtonLink>
          </div>
        ) : (
          <div className="flex flex-wrap items-start gap-8 lg:gap-10">
            <ul className="m-0 flex min-w-0 flex-[999_1_560px] list-none flex-col gap-3.5 p-0">
              {items.map((item) => (
                <CartItemCard
                  key={item.id}
                  item={item}
                  allItems={items}
                  busy={busyId === item.id || busyId === "all"}
                  onQuantity={(q) => void updateQuantity(item.id, q)}
                  onRemove={() => setPending({ kind: "item", item })}
                />
              ))}
            </ul>

            <aside
              className="flex w-full min-w-0 flex-col gap-4 rounded-[24px] border border-line bg-white p-5 sm:p-6 lg:sticky lg:top-24 lg:w-auto lg:flex-[1_1_340px]"
              aria-label={t("สรุปคำสั่งซื้อ")}
            >
              <h2 className="m-0 text-lg font-bold">{t("สรุปคำสั่งซื้อ")}</h2>
              <dl className="m-0 flex flex-col gap-2.5 border-t border-line pt-4 text-[15px]">
                <div className="flex justify-between">
                  <dt className="text-muted">{t("ยอดสินค้า (")}{count} {t("ชิ้น)")}</dt>
                  <dd className="m-0">{formatBaht(subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t("ค่าจัดส่ง")}</dt>
                  <dd className="m-0 text-right">{deliveryFee === 0 ? t("ส่งฟรี") : t("{deliveryFee} ฿", { deliveryFee: deliveryFee })}</dd>
                </div>
                <p className="m-0 text-sm leading-relaxed text-muted">{t("มารับที่ร้านไม่มีค่าส่ง ·")} {shippingHint(subtotal)}</p>
              </dl>
              <div className="flex items-baseline justify-between border-t border-line pt-4">
                <span className="font-semibold">{t("รวมถ้าจัดส่ง")}</span>
                <span className="text-2xl font-bold">{formatBaht(subtotal + deliveryFee)}</span>
              </div>
              <ButtonLink href="/checkout" size="lg" block>
                {t("ไปชำระเงิน")}
              </ButtonLink>
              <ButtonLink href={menuHref} variant="secondary" block>
                {t("เลือกซื้อต่อ")}
              </ButtonLink>
            </aside>
          </div>
        )}
      </main>

      <Dialog
        open={pending !== null}
        onClose={closeDialog}
        title={pending?.kind === "all" ? t("ล้างตะกร้า?") : t("เอาออกจากตะกร้า?")}
        footer={
          <>
            <Button variant="secondary" onClick={closeDialog}>
              {t("ยังก่อน")}
            </Button>
            <Button variant="dangerSolid" onClick={confirmRemoval}>{pending?.kind === "all" ? t("ล้างทั้งหมด") : t("เอาออก")}</Button>
          </>
        }
      >
        <p className="m-0 text-[15px] text-subtle">
          {pending?.kind === "item"
            ? t("{productName}{v1} จะถูกเอาออกจากตะกร้า", { productName: pending.item.productName, v1: pending.item.selectedOption ? ` (${pending.item.selectedOption})` : "" })
            : t("สินค้าทุกรายการจะถูกเอาออกจากตะกร้า")}
        </p>
      </Dialog>
    </div>
  );
}

/** สั่งเพิ่มอีกเท่าไรค่าส่งจะลดลง — ขั้นเดียวกับ shippingFeeFor */
const shippingHint = (subtotal: number) => {
  if (subtotal < 100) return t("ซื้อเพิ่ม {v0} ค่าส่งเหลือ 20 ฿", { v0: formatBaht(100 - subtotal) });
  if (subtotal <= 500) return t("ซื้อเพิ่มอีกเกิน {v0} ส่งฟรี", { v0: formatBaht(500 - subtotal) });
  return t("ได้ส่งฟรีแล้ว");
};
