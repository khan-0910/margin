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
  const pad = size === "lg" ? "py-2.5" : size === "md" ? "py-2" : "px-3.5 py-1.5";

  return (
    <div
      role="tablist"
      className={`relative flex gap-1 rounded-xl p-1 bg-gray-200/80 dark:bg-slate-800 midnight:bg-[#0b0b0b] midnight:ring-1 midnight:ring-gray-800 ${className}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`relative ${size === "sm" ? "" : "flex-1"} ${pad} rounded-lg text-sm font-medium cursor-pointer outline-none
              focus-visible:ring-2 focus-visible:ring-blue-400 transition-colors duration-200
              ${active
                ? "text-white"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 midnight:text-gray-400 midnight:hover:text-gray-100"}`}
          >
            {active && (
              <motion.span
                layoutId={`pill-${id}`}
                className="absolute inset-0 rounded-lg bg-blue-600 dark:bg-blue-500 midnight:bg-blue-700 shadow-md shadow-blue-600/25"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative z-10">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
