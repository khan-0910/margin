"use client";

import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { motion, AnimatePresence } from "framer-motion";
import { attendanceColor } from "./AttendanceRing";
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
 * Bar per course, drawn in with GSAP. A what-if slider projects attendance
 * if you attend (+) or skip (−) the next N classes (labs count double).
 */
export default function AttendanceOverview({ attendance }: { attendance: Course[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [delta, setDelta] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      attendance
        .filter((c) => (c.totalClasses ?? 0) > 0)
        .map((c) => {
          const attended = c.attendedClasses ?? 0;
          const total = c.totalClasses ?? 0;
          const step = isLab(c) ? 2 : 1;
          const n = Math.abs(delta) * step;
          const pAttended = delta > 0 ? attended + n : attended;
          const pTotal = total + n;
          return {
            key: c.courseCode,
            title: c.courseTitle,
            code: c.courseCode,
            lab: isLab(c),
            attended,
            total,
            now: (attended / total) * 100,
            projected: (pAttended / pTotal) * 100,
          };
        })
        .sort((a, b) => a.now - b.now),
    [attendance, delta]
  );

  const overall = useMemo(() => {
    const a = rows.reduce((s, r) => s + r.attended, 0);
    const t = rows.reduce((s, r) => s + r.total, 0);
    return t ? (a / t) * 100 : 0;
  }, [rows]);

  // Entrance: bars grow from 0 in a stagger, rows slide in.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(".ao-row", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: "power3.out" });
        gsap.fromTo(".ao-bar", { scaleX: 0 }, { scaleX: 1, transformOrigin: "left center", duration: 1.1, stagger: 0.06, ease: "expo.out", delay: 0.1 });
        gsap.fromTo(".ao-threshold", { scaleY: 0 }, { scaleY: 1, transformOrigin: "top", duration: 0.6, ease: "power2.out", delay: 0.4 });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [attendance.length], revertOnUpdate: true }
  );

  if (rows.length === 0) return null;

  const sel = rows.find((r) => r.key === selected);
  const dangerCount = rows.filter((r) => r.projected < 75).length;

  return (
    <div
      ref={root}
      className="mx-2 mb-2 rounded-2xl border border-gray-200/70 dark:border-slate-700/60 midnight:border-gray-800 bg-white/70 dark:bg-slate-800/60 midnight:bg-[#070707] backdrop-blur p-4 md:p-6 shadow-sm"
    >
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Overall</p>
          <p className="text-3xl font-bold" style={{ color: attendanceColor(overall) }}>
            <AnimatedNumber value={overall} decimals={1} suffix="%" />
          </p>
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            key={delta === 0 ? "now" : dangerCount}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`text-sm text-right ${dangerCount ? "text-red-500" : "text-emerald-500"}`}
          >
            {dangerCount === 0
              ? delta === 0 ? "All courses above 75%" : "Still safe everywhere"
              : `${dangerCount} course${dangerCount > 1 ? "s" : ""} below 75%`}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Bars */}
      <div className="relative space-y-2.5">
        <div
          className="ao-threshold pointer-events-none absolute top-0 bottom-0 w-px border-l-2 border-dashed border-red-400/70 z-10"
          style={{ left: "75%" }}
        >
          <span className="absolute -top-5 -translate-x-1/2 text-[10px] font-semibold text-red-400">75%</span>
        </div>
        {rows.map((r) => {
          const color = attendanceColor(r.projected);
          const active = selected === r.key;
          return (
            <button
              key={r.key}
              onClick={() => setSelected(active ? null : r.key)}
              className={`ao-row group w-full text-left cursor-pointer rounded-lg transition-opacity ${selected && !active ? "opacity-45" : ""}`}
            >
              <div className="flex justify-between text-xs mb-1 text-gray-600 dark:text-gray-300 midnight:text-gray-300">
                <span className="truncate pr-2">
                  {r.title}
                  {r.lab && <span className="ml-1.5 rounded bg-violet-500/15 text-violet-500 px-1 py-px text-[10px]">LAB</span>}
                </span>
                <span className="tabular-nums font-semibold" style={{ color }}>
                  {r.projected.toFixed(1)}%
                </span>
              </div>
              <div className="relative h-2.5 rounded-full bg-gray-200 dark:bg-slate-700 midnight:bg-gray-900 overflow-hidden">
                {/* Ghost of current value when projecting */}
                {delta !== 0 && (
                  <div className="absolute inset-y-0 left-0 rounded-full bg-gray-400/30" style={{ width: `${r.now}%` }} />
                )}
                <div className="ao-bar absolute inset-y-0 left-0 w-full">
                  <motion.div
                    className="h-full rounded-full group-hover:brightness-110"
                    animate={{ width: `${r.projected}%`, backgroundColor: color }}
                    transition={{ type: "spring", stiffness: 160, damping: 22 }}
                    style={{ boxShadow: `0 0 10px ${color}66` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detail for tapped course */}
      <AnimatePresence>
        {sel && (
          <motion.div
            key={sel.key}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                ["Attended", sel.attended],
                ["Total", sel.total],
                [
                  sel.now >= 75 ? "Can skip" : "Must attend",
                  sel.now >= 75
                    ? Math.floor((sel.attended / 0.75 - sel.total) / (sel.lab ? 2 : 1))
                    : Math.ceil((0.75 * sel.total - sel.attended) / 0.25 / (sel.lab ? 2 : 1)),
                ],
              ].map(([k, v]) => (
                <div key={k as string} className="rounded-xl bg-gray-100 dark:bg-slate-900/70 midnight:bg-gray-950 py-2">
                  <p className="text-[11px] text-gray-500">{k}</p>
                  <p className="text-lg font-bold"><AnimatedNumber value={v as number} /></p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* What-if slider */}
      <div className="mt-5">
        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5">
          <span>Skip next</span>
          <span className="font-semibold text-gray-800 dark:text-gray-100 midnight:text-gray-100">
            {delta === 0 ? "What if…" : delta > 0 ? `Attend next ${delta}` : `Skip next ${-delta}`}
          </span>
          <span>Attend next</span>
        </div>
        <input
          type="range"
          min={-10}
          max={10}
          step={1}
          value={delta}
          onChange={(e) => setDelta(Number(e.target.value))}
          onDoubleClick={() => setDelta(0)}
          aria-label="Project attendance by skipping or attending upcoming classes"
          className="whatif-range w-full"
        />
      </div>
    </div>
  );
}
