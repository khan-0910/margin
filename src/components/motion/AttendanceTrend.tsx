"use client";

import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { motion, AnimatePresence } from "framer-motion";
import { attendanceColor } from "./AttendanceRing";

gsap.registerPlugin(useGSAP);

type Entry = { date: string; status: string };

const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function parseDate(s: string) {
  const [d, m, y] = s.split("-");
  const mi = MONTHS[m?.slice(0, 3).toLowerCase()] ?? Number(m) - 1;
  return new Date(Number(y), mi, Number(d)).getTime();
}
const statusColor = (s: string) => {
  const k = s.toLowerCase();
  return k === "present" ? "#22c55e" : k === "absent" ? "#ef4444" : k === "on duty" ? "#f59e0b" : "#94a3b8";
};

const W = 320, H = 120, PX = 10, PT = 14, PB = 18;

/**
 * Running attendance % across every class held, drawn in with GSAP.
 * Drag / hover over the chart to scrub through individual classes.
 */
export default function AttendanceTrend({ entries }: { entries: Entry[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const points = useMemo(() => {
    const chron = [...(entries || [])].filter((e) => e?.date).sort((a, b) => parseDate(a.date) - parseDate(b.date));
    let attended = 0;
    return chron.map((e, i) => {
      const k = e.status.toLowerCase();
      if (k === "present" || k === "on duty") attended++;
      return { ...e, pct: (attended / (i + 1)) * 100 };
    });
  }, [entries]);

  const n = points.length;
  const minPct = Math.min(60, ...points.map((p) => p.pct));
  const x = (i: number) => PX + (n <= 1 ? (W - 2 * PX) / 2 : (i / (n - 1)) * (W - 2 * PX));
  const y = (p: number) => PT + (1 - (p - minPct) / (100 - minPct || 1)) * (H - PT - PB);

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`).join(" ");
  const area = n ? `${line} L${x(n - 1)},${H - PB} L${x(0)},${H - PB} Z` : "";
  const last = points[n - 1];
  const color = attendanceColor(last?.pct ?? 100);

  useGSAP(
    () => {
      const path = root.current?.querySelector<SVGPathElement>(".tr-line");
      if (!path) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const len = path.getTotalLength();
        gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", delay: 0.15 });
        gsap.fromTo(".tr-area", { opacity: 0 }, { opacity: 1, duration: 1, delay: 0.7 });
        gsap.fromTo(".tr-dot", { scale: 0, transformOrigin: "center" }, { scale: 1, duration: 0.35, stagger: 1.2 / Math.max(n, 1), delay: 0.2, ease: "back.out(3)" });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [n], revertOnUpdate: true }
  );

  if (n < 2) return null;

  const onMove = (clientX: number) => {
    const svg = root.current?.querySelector("svg");
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const rel = ((clientX - r.left) / r.width) * W;
    const i = Math.round(((rel - PX) / (W - 2 * PX)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const h = hover !== null ? points[hover] : null;

  return (
    <div ref={root} className="rounded-xl bg-white/60 dark:bg-slate-900/60 midnight:bg-[#0b0b0b] border border-gray-200/70 dark:border-slate-700/50 midnight:border-gray-800 p-3 mb-3">
      <div className="flex items-baseline justify-between mb-1 h-9">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Attendance over time</span>
        <AnimatePresence mode="wait">
          <motion.div
            key={h ? hover : "last"}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="text-right"
          >
            <div className="text-sm font-bold tabular-nums" style={{ color: attendanceColor((h ?? last).pct) }}>
              {(h ?? last).pct.toFixed(1)}%
            </div>
            <div className="text-[10px] text-gray-500">
              {h ? <>{h.date} · <span style={{ color: statusColor(h.status) }}>{h.status}</span></> : `after ${n} classes`}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto touch-none select-none cursor-crosshair overflow-visible"
        onPointerMove={(e) => onMove(e.clientX)}
        onPointerDown={(e) => onMove(e.clientX)}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="trFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* 75% guide */}
        {75 >= minPct && (
          <g>
            <line x1={PX} x2={W - PX} y1={y(75)} y2={y(75)} stroke="#ef4444" strokeOpacity="0.5" strokeDasharray="4 4" />
            <text x={W - PX} y={y(75) - 4} textAnchor="end" fontSize="9" fill="#ef4444" fillOpacity="0.8">75%</text>
          </g>
        )}

        <path className="tr-area" d={area} fill="url(#trFill)" />
        <path className="tr-line" d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

        {points.map((p, i) => (
          <circle
            key={i}
            className="tr-dot"
            cx={x(i)}
            cy={y(p.pct)}
            r={hover === i ? 5 : 3}
            fill={statusColor(p.status)}
            stroke="var(--tr-ring, #0b0b0b)"
            strokeWidth="1.5"
            style={{ transition: "r 0.15s" }}
          />
        ))}

        {h && hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={PT - 6} y2={H - PB} stroke="currentColor" strokeOpacity="0.25" className="text-gray-500" />
        )}

        <text x={PX} y={H - 4} fontSize="9" fill="currentColor" className="text-gray-400">{points[0].date}</text>
        <text x={W - PX} y={H - 4} fontSize="9" textAnchor="end" fill="currentColor" className="text-gray-400">{last.date}</text>
      </svg>

      {/* Class-by-class strip */}
      <div className="mt-2 flex flex-wrap gap-1">
        {points.map((p, i) => (
          <button
            key={i}
            type="button"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onClick={() => setHover(i)}
            title={`${p.date} – ${p.status}`}
            className={`h-3 w-3 rounded-[3px] transition-transform ${hover === i ? "scale-150" : "hover:scale-125"}`}
            style={{ background: statusColor(p.status) }}
          />
        ))}
      </div>
    </div>
  );
}
