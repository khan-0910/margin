"use client";

// Cards that used to crowd the Today board. They now live with the tab they belong to:
// MarksStats + GradeNeededCard on Exams > Marks, StreakCard + ODCard on Attendance.
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import AnimatedNumber from "../motion/AnimatedNumber";
import { attendanceStreak, gradeNeeded } from "@/lib/home";

const EASE = [0.22, 1, 0.36, 1] as const;
const CARD = "rounded-2xl bg-surface-1 p-4 md:p-5 text-ink-1";
const LABEL = "text-xs font-semibold text-ink-3";

/** Figure that folds away; closed it shows only the label, so nothing leaks over a shoulder */
function Reveal({ label, open, onToggle, footer, children }: { label: string; open: boolean; onToggle: () => void; footer?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={`${CARD} flex flex-col p-0! md:p-0!`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex-1 rounded-2xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-blue-500 md:p-5">
        <span className={`flex items-center justify-between ${LABEL}`}>
          <span>{label}</span>
          <span>{open ? "Hide" : "Show"}</span>
        </span>
        <AnimatePresence initial={false} mode="wait">
          {open ? (
            <motion.span key="v" initial={{ opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(6px)" }} transition={{ duration: 0.25, ease: EASE }} className="mt-2 block text-[28px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
              {children}
            </motion.span>
          ) : (
            <motion.span key="h" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="mt-3 flex h-[28px] items-center gap-1.5">
              {[0, 1, 2, 3].map((k) => <span key={k} className="h-2 w-5 rounded-full bg-ink-3/30" />)}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      {footer && <div className="-mt-1 px-4 pb-4 md:px-5 md:pb-5">{footer}</div>}
    </div>
  );
}

export function MarksStats({ marksData, setGradesDisplayIsOpen }: Record<string, any>) {
  // hidden on every visit, a tap shows it; never saved, so it is hidden again next time
  const [cgpaOpen, setCgpaOpen] = useState(false);
  const cg = marksData?.cgpa;
  const credits = Number(cg?.creditsEarned) + Number(cg?.nonGradedRequirement || 0);
  const [creditsOpen, setOpen] = useState(false);
  useEffect(() => setOpen(localStorage.getItem("creditsOpen") === "1"), []);
  const toggleCredits = () => {
    localStorage.setItem("creditsOpen", creditsOpen ? "0" : "1");
    setOpen(!creditsOpen);
  };
  if (!cg) return null;
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 px-3 md:px-0">
      <Reveal label="CGPA" open={cgpaOpen} onToggle={() => setCgpaOpen(!cgpaOpen)}>
        <AnimatedNumber value={Number(cg.cgpa)} decimals={2} />
      </Reveal>
      {Number.isFinite(credits) && (
        <Reveal
          label="Credits earned"
          open={creditsOpen}
          onToggle={toggleCredits}
          footer={<button type="button" onClick={() => setGradesDisplayIsOpen(true)} className="text-xs font-semibold text-ink-2 underline underline-offset-2 hover:text-ink-1">Grade history</button>}
        >
          <AnimatedNumber value={credits} />
        </Reveal>
      )}
    </div>
  );
}

export function GradeNeededCard({ marksData }: Record<string, any>) {
  const grades = useMemo(() => {
    const all = gradeNeeded(marksData?.courses);
    return [...all.filter((c) => c.left > 0), ...all.filter((c) => c.left === 0)];
  }, [marksData]);
  if (!grades.length) return null;
  const pending = grades.some((c) => c.left > 0);
  const pill = (need: number) => (need <= 60 ? "text-mint-ink bg-mint" : need <= 85 ? "text-butter-ink bg-butter" : "text-rose-ink bg-rose");
  return (
    <section className={`${CARD} mx-3 mb-4 md:mx-0`}>
      <p className={LABEL}>{pending ? "Grade needed" : "Grades this semester"}</p>
      <ul className="mt-2 divide-y divide-line">
        {grades.map((c: any, k: number) => {
          const from = c.grades.findIndex((x: any) => x.need !== null);
          const shown = from < 0 ? [] : c.grades.slice(from, from + 3);
          return (
            <li key={k} className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">
                  {c.title}
                  {/lab/i.test(c.type || "") && <span className="ml-1.5 text-xs font-semibold text-ink-3">Lab</span>}
                </p>
                <p className="text-xs text-ink-3 tabular-nums">
                  {c.left === 0 ? `${c.scored} of 100` : `${c.scored} of ${c.done} so far · ${c.onlyFinalLeft ? "FAT left" : `${c.left} marks left`}`}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-1.5">
                {c.left === 0 ? (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${c.now === "F" ? "bg-rose text-rose-ink" : "bg-surface-2 text-ink-1"}`}>{c.now} grade</span>
                ) : shown.length === 0 ? (
                  <span className="rounded-full bg-rose px-2.5 py-0.5 text-xs font-bold text-rose-ink">Pass is out of reach</span>
                ) : (
                  shown.map((x: any) => (
                    <span key={x.g} className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${x.need === 0 ? "bg-surface-2 text-ink-1" : pill(x.need)}`}>
                      {x.g} {x.need === 0 ? "secured" : `${x.need}%${c.onlyFinalLeft ? " in FAT" : ""}`}
                    </span>
                  ))
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-ink-3">Fixed cut-offs: S 90, A 80, B 70, C 60, D 55, E 50, and 40% in FAT to pass. Relative grading can move them.</p>
    </section>
  );
}

export function StreakCard({ attendance }: Record<string, any>) {
  const streak = useMemo(() => attendanceStreak((attendance || []).filter((c: any) => Number(c.totalClasses) > 0)), [attendance]);
  if (!streak.total) return null;
  return (
    <section className={CARD}>
      <div className={`flex items-center justify-between ${LABEL}`}>
        <span>Streak</span>
        <span className="tabular-nums">Best {streak.best}</span>
      </div>
      <p className="mt-2 flex items-baseline gap-2">
        <span className={`text-[28px] font-extrabold leading-none tabular-nums ${streak.current ? "text-blue-500" : ""}`}>
          <AnimatedNumber value={streak.current} />
        </span>
        <span className="text-xs font-semibold text-ink-2">
          {streak.current === 0
            ? "Missed the last one, the next class starts a new run"
            : streak.current >= streak.best
              ? "in a row, your best yet"
              : `in a row, ${streak.best - streak.current} to beat your best`}
        </span>
      </p>
      <div className="mt-3 flex h-6 items-end gap-0.5" aria-label="Recent classes">
        {streak.recent.map((e: any, k: number) => (
          <span
            key={k}
            title={`${e.date.toLocaleDateString("en-US", { day: "numeric", month: "short" })} · ${e.course} · ${e.missed ? "Absent" : e.od ? "On duty" : "Present"}`}
            className={`max-w-2.5 flex-1 rounded-full ${e.missed ? "h-2/5 bg-rose-mid" : e.od ? "h-full bg-sky-mid" : "h-full bg-mint-mid"}`}
          />
        ))}
      </div>
    </section>
  );
}

export function ODCard({ ODhoursData, setODhoursIsOpen }: Record<string, any>) {
  const total = Array.isArray(ODhoursData) ? ODhoursData.reduce((s: number, d: any) => s + (d.total || 0), 0) : 0;
  return (
    <button type="button" onClick={() => setODhoursIsOpen(true)} className={`${CARD} text-left outline-none transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-blue-500`}>
      <div className={`flex items-center justify-between ${LABEL}`}>
        <span>OD hours</span>
        <span>&rsaquo;</span>
      </div>
      <p className="mt-2 text-[28px] font-extrabold leading-none tabular-nums">
        <AnimatedNumber value={total} />
        <span className="ml-1 text-sm font-semibold text-ink-3">/ 40</span>
      </p>
    </button>
  );
}
