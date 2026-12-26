import { cx } from "@/components/ds";
import type { DeliveryQuote } from "@/lib/checkout";
import { formatDistance } from "@/lib/delivery";
import { t } from "@/lib/i18n";

/** ใต้แผนที่ปักหมุด — บอกว่าส่งจากสาขาไหน หรือทำไมส่งไม่ได้ (null = กำลังตรวจ) */
export default function DeliveryBranchNote({ quote }: { quote: DeliveryQuote | null }) {
  if (quote?.status === "NO_BRANCH") return null;
  const ok = quote?.status === "OK";
  const branch = quote?.branchName ?? "";
  const distance = quote?.km != null ? formatDistance(quote.km * 1000) : "";

  return (
    <div
      role="status"
      className={cx(
        "rounded-2xl border px-4 py-3 text-sm",
        !quote ? "border-line bg-cream text-muted" : ok ? "border-line bg-warn-bg text-ink" : "border-error/30 bg-danger-soft text-error",
      )}
    >
      {!quote ? (
        t("กำลังหาสาขาที่ใกล้ที่สุด…")
      ) : ok ? (
        <>
          🏪 {t("จัดส่งจาก")} <span className="font-semibold">{branch}</span>
          {distance && <span className="text-muted"> · {t("ห่างประมาณ {distance}", { distance })}</span>}
        </>
      ) : quote.status === "OUT_OF_RANGE" ? (
        t("อยู่นอกระยะจัดส่ง — ส่งได้ไม่เกิน {maxKm} กม. แต่{branch}อยู่ห่าง {distance} ลองปักหมุดใหม่หรือเลือกมารับที่ร้าน", {
          maxKm: quote.maxKm,
          branch,
          distance,
        })
      ) : (
        t("ไม่มีสาขาในระยะจัดส่งที่มีของครบ — {branch} ขาด: {items}", { branch, items: quote.missing ?? "" })
      )}
    </div>
  );
}
