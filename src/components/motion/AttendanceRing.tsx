"use client";

import { motion } from "framer-motion";
import AnimatedNumber from "./AnimatedNumber";

export type Tone = "mint" | "butter" | "rose";

/** Attendance status as a highlighter: mint is safe, butter is near the line, rose is below 75%. */
export function toneFor(p: number): Tone {
  return p < 75 ? "rose" : p < 85 ? "butter" : "mint";
}

// Static class names so Tailwind can see them
const TONES = {
  mint: { fill: "bg-mint-mid", text: "text-mint-ink", mid: "var(--hl-mint-mid)", ink: "var(--hl-mint-ink)", soft: "var(--hl-mint)" },
  butter: { fill: "bg-butter-mid", text: "text-butter-ink", mid: "var(--hl-butter-mid)", ink: "var(--hl-butter-ink)", soft: "var(--hl-butter)" },
  rose: { fill: "bg-rose-mid", text: "text-rose-ink", mid: "var(--hl-rose-mid)", ink: "var(--hl-rose-ink)", soft: "var(--hl-rose)" },
} as const;

export function statusTone(p: number) {
  return TONES[toneFor(p)];
}

/** Ink colour for a percentage, for inline styles */
export function attendanceColor(p: number) {
  return statusTone(p).ink;
}

/** Circular meter that draws itself in once; the label tweens. */
export default function AttendanceRing({
  percent,
  label,
  size = 88,
  stroke = 6,
  delay = 0,
  color: colorOverride,
  children,
}: {
  percent: number;
  label?: number | string;
  size?: number;
  stroke?: number;
  delay?: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0));
  const r = (size - stroke) / 2;
  const t = statusTone(p);
  const color = colorOverride ?? t.mid;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} stroke="var(--surface-2)" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: p / 100 }}
          transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-[15px] font-medium text-ink-1 tabular-nums">
        {children ?? <AnimatedNumber value={label ?? p} suffix="%" />}
      </div>
    </div>
  );
}
