"use client";

import { motion } from "framer-motion";
import { useId } from "react";

export type TabOption<T extends string> = { value: T; label: React.ReactNode };

/**
 * Tab bar with a pill that slides between options (shared layoutId).
 * `size="lg"` is the main nav, `size="md"` the sub-tabs, `size="sm"` day chips.
 */
export default function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  className = "",
}: {
  options: TabOption<T>[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const id = useId();
  const pad = size === "lg" ? "h-10 px-4" : size === "md" ? "h-9 px-4" : "h-9 px-3.5";

  return (
    <div
      role="tablist"
      className={`relative flex gap-1 rounded-2xl p-1 bg-surface-1/70 shadow-[0_1px_2px_rgb(0_0_0/0.06)] ${className}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`relative ${size === "sm" ? "" : "flex-1"} ${pad} inline-flex items-center justify-center rounded-xl text-sm font-semibold cursor-pointer outline-none whitespace-nowrap
              focus-visible:ring-2 focus-visible:ring-blue-300 transition-colors duration-150
              ${active ? "text-on-accent" : "text-ink-2 hover:text-ink-1"}`}
          >
            {active && (
              <motion.span
                layoutId={`pill-${id}`}
                className="absolute inset-0 rounded-xl bg-blue-500 shadow-[0_6px_14px_-6px_rgb(242_140_56/0.45)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative z-10">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
