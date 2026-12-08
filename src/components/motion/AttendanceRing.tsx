"use client";

import { motion } from "framer-motion";
import AnimatedNumber from "./AnimatedNumber";

export function attendanceColor(p: number) {
  return p < 75 ? "#ef4444" : p < 85 ? "#f59e0b" : "#22c55e";
}

/** Circular attendance meter that draws itself in and counts up the label. */
export default function AttendanceRing({
  percent,
  label,
  size = 104,
  stroke = 9,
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
  const color = colorOverride ?? attendanceColor(p);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-slate-200 dark:stroke-slate-700 midnight:stroke-gray-800"
        />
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
          transition={{ duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${color}55)` }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-lg font-bold text-gray-900 dark:text-gray-100 midnight:text-gray-100">
        {children ?? <AnimatedNumber value={label ?? p} suffix="%" />}
      </div>
    </div>
  );
}
