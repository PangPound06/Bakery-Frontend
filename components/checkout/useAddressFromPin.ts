"use client";

import { useRef, useState } from "react";
import { fetchPinAddress } from "@/lib/checkout";
import type { LatLng } from "@/lib/delivery";

type Fill =
  | { state: "idle" }
  | { state: "loading" }
  /** หาที่อยู่ของหมุดไม่ได้ */
  | { state: "failed" }
  /** text = ที่ระบบเติมให้ · previous = ที่อยู่เดิมก่อนถูกแทน (ว่าง = ไม่มี) */
  | { state: "filled"; text: string; previous: string };

/**
 * เติมช่องที่อยู่จัดส่งจากหมุด (BUSINESS_RULES.md ข้อ 5)
 *
 * กด "ใช้ตำแหน่งปัจจุบัน" = เติมเสมอ (กลับไปใช้ที่อยู่เดิมได้)
 * แตะ/ลากหมุด = เติมเฉพาะตอนช่องว่าง หรือยังเป็นข้อความที่ระบบเติมไว้ — ไม่ทับที่อยู่ที่ลูกค้าพิมพ์
 */
export function useAddressFromPin(address: string, setAddress: (next: (current: string) => string) => void) {
  const [fill, setFill] = useState<Fill>({ state: "idle" });
  const request = useRef(0);

  const autoFilled = fill.state === "filled" && fill.text === address;

  const fillFrom = async (pin: LatLng, fromCurrentLocation: boolean) => {
    // กำลังรอผลของหมุดก่อนหน้า = ต้องถามใหม่ ไม่งั้นได้ที่อยู่ของหมุดเก่า
    if (!fromCurrentLocation && address.trim() && !autoFilled && fill.state !== "loading") return;
    const previous = autoFilled ? fill.previous : address;
    const id = ++request.current;
    setFill({ state: "loading" });
    const found = await fetchPinAddress(pin);
    if (id !== request.current) return; // ขยับหมุดใหม่ หรือลูกค้าพิมพ์เองระหว่างรอ
    if (!found) return setFill({ state: "failed" });
    setAddress(() => found);
    setFill({ state: "filled", text: found, previous: previous === found ? "" : previous });
  };

  /** ลูกค้าพิมพ์เอง — ผลที่กำลังรออยู่ต้องไม่มาทับ */
  const onTyped = () => {
    request.current++;
    if (fill.state === "loading" || fill.state === "failed") setFill({ state: "idle" });
  };

  const undo = () => {
    if (fill.state !== "filled") return;
    const { previous } = fill;
    setAddress(() => previous);
    setFill({ state: "idle" });
  };

  return {
    loading: fill.state === "loading",
    failed: fill.state === "failed",
    autoFilled,
    canUndo: autoFilled && fill.previous.trim() !== "",
    fillFrom,
    onTyped,
    undo,
  };
}
