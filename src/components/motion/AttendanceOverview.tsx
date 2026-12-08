"use client";

import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { motion, AnimatePresence } from "framer-motion";
import { statusTone } from "./AttendanceRing";
import AnimatedNumber from "./AnimatedNumber";

gsap.registerPlugin(useGSAP);

type Course = {
  courseCode: string;
  courseTitle: string;
  attendedClasses: number | null;
  totalClasses: number | null;
  slotName?: string;
};

const isLab = (c: Course) => c.slotName?.startsWith("L") || c.courseCode?.includes("(L)");

/**
 * Bar per course, drawn in with GSAP. Tap a row for its numbers.
 */
export default function AttendanceOverview({ attendance }: { attendance: Course[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      attendance
        .filter((c) => (c.totalClasses ?? 0) > 0)
        .map((c) => {
          const attended = c.attendedClasses ?? 0;
          const total = c.totalClasses ?? 0;
          return {
            key: c.courseCode,
            title: c.courseTitle,
            code: c.courseCode,
            lab: isLab(c),
            attended,
            total,
            now: (attended / total) * 100,
            projected: (attended / total) * 100,
          };
        })
        .sort((a, b) => a.now - b.now),
    [attendance]
  );

  // Entrance: bars grow from 0 in a stagger, rows slide in.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(".ao-row", { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.04, ease: "power3.out" });
        gsap.fromTo(".ao-bar", { scaleX: 0 }, { scaleX: 1, transformOrigin: "left center", duration: 0.7, stagger: 0.04, ease: "power3.out", delay: 0.1 });
        gsap.fromTo(".ao-threshold", { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power3.out", delay: 0.3 });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [attendance.length], revertOnUpdate: true }
  );

  if (rows.length === 0) return null;

  const sel = rows.find((r) => r.key === selected);
  const dangerCount = rows.filter((r) => r.projected < 75).length;
  const EASE = [0.22, 1, 0.36, 1] as const;

  return (
    <section ref={root} className="mx-3 md:mx-0 card-soft p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-2xl text-ink-1">By course</h2>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={dangerCount}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={`text-sm ${dangerCount ? "text-rose-ink" : "text-mint-ink"}`}
          >
            {dangerCount === 0
              ? "All above 75%"
              : `${dangerCount} below 75%`}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Bars */}
      <div className="relative mt-6 space-y-4">
        <div className="ao-threshold pointer-events-none absolute -top-5 bottom-0 z-10" style={{ left: "75%" }}>
          <span className="absolute -top-0.5 -translate-x-1/2 font-mono text-[11px] text-ink-3">75</span>
          <span className="absolute top-4 bottom-0 w-px bg-ink-3/40" />
        </div>
        {rows.map((r) => {
          const t = statusTone(r.projected);
          const active = selected === r.key;
          return (
            <button
              key={r.key}
              onClick={() => setSelected(active ? null : r.key)}
              className={`ao-row block w-full text-left cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-blue-300 transition-opacity duration-150 ${selected && !active ? "opacity-50" : ""}`}
            >
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="truncate text-ink-1">
                  {r.title}
                  {r.lab && <span className="ml-2 text-xs text-ink-3">Lab</span>}
                </span>
                <span className={`tabular-nums ${t.text}`}>{r.projected.toFixed(1)}%</span>
              </div>
              <div className="relative mt-2 h-2.5 rounded-[4px] bg-surface-2">
                <div className="ao-bar absolute inset-0">
                  <motion.div
                    className={`h-full rounded-[4px] ${t.fill}`}
                    animate={{ width: `${r.projected}%` }}
                    transition={{ duration: 0.35, ease: EASE }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detail for the tapped course */}
      <AnimatePresence initial={false}>
        {sel && (
          <motion.div
            key={sel.key}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="overflow-hidden"
          >
            <dl className="mt-5 grid grid-cols-3 gap-2">
              {[
                ["Attended", sel.attended],
                ["Held", sel.total],
                [
                  sel.now >= 75 ? "Can skip" : "Must attend",
                  sel.now >= 75
                    ? Math.max(0, Math.floor((sel.attended / 0.75 - sel.total) / (sel.lab ? 2 : 1)))
                    : Math.ceil((0.75 * sel.total - sel.attended) / 0.25 / (sel.lab ? 2 : 1)),
                ],
              ].map(([k, v]) => (
                <div key={k as string} className="rounded-xl bg-surface-2 px-3 py-2.5">
                  <dt className="text-xs text-ink-3">{k}</dt>
                  <dd className="mt-1 text-lg font-medium text-ink-1 tabular-nums"><AnimatedNumber value={v as number} /></dd>
                </div>
              ))}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>

    </section>
  );
}
