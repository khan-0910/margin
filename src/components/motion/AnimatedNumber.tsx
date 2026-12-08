"use client";

import { animate, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * Counts up to `value` on mount, and tweens on later changes.
 * Non-numeric values (e.g. "###", "12/15") are shown as-is.
 */
export default function AnimatedNumber({
  value,
  decimals,
  duration = 0.6,
  suffix = "",
}: {
  value: number | string | null | undefined;
  decimals?: number;
  duration?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const num = typeof value === "number" ? value : Number(value);
  const isNum = value !== null && value !== undefined && value !== "" && Number.isFinite(num);
  const places = decimals ?? (isNum ? (String(value).split(".")[1]?.length ?? 0) : 0);
  const [shown, setShown] = useState(0);
  const current = useRef(0); // value currently on screen

  useEffect(() => {
    if (!isNum) return;
    const set = (v: number) => { current.current = v; setShown(v); };
    if (reduce || current.current === num) { set(num); return; }
    const controls = animate(current.current, num, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: set,
      onComplete: () => set(num),
    });
    return () => controls.stop();
  }, [num, isNum, reduce, duration]);

  if (!isNum) return <span ref={ref}>{value ?? ""}</span>;
  return (
    <span ref={ref} className="tabular-nums">
      {shown.toFixed(places)}
      {suffix}
    </span>
  );
}
