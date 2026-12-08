"use client";
import { asset } from "@/lib/basePath";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import config from "../../../config.json";
import AnimatedNumber from "../motion/AnimatedNumber";
import { statusTone } from "../motion/AttendanceRing";
import { attendanceStreak, bunkBudget, gradeNeeded, classesOn, clock, dayKey, dayOrderMap, holidaySet, nextExam, timetableDay, weekPlan } from "@/lib/home";
import { analyzeAllCalendars } from "@/lib/analyzeCalendar";

const EASE = [0.22, 1, 0.36, 1] as const;
// Marks tile fills what is left of its row; index = (streak ? 2 : 0) + (credits ? 1 : 0). Static strings for Tailwind
const MARKS_SPAN = ["col-span-2 md:col-span-4", "md:col-span-3", "col-span-2 md:col-span-2", "md:col-span-1"];
const MEALS = [
  { key: "Breakfast", from: 7, to: 9.5 },
  { key: "Lunch", from: 12, to: 14.5 },
  { key: "Snacks", from: 16.5, to: 18 },
  { key: "Dinner", from: 19, to: 21.5 },
];

function Tile({ className = "", onClick, i, children }: { className?: string; onClick?: () => void; i: number; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 26, delay: i * 0.05 }}
      whileHover={onClick ? { y: -4 } : undefined}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      className={`relative flex flex-col overflow-hidden rounded-3xl p-5 md:p-6 text-left outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${onClick ? "cursor-pointer" : "cursor-default"} ${className}`}
    >
      {children}
    </motion.button>
  );
}

// Tile whose figure folds away; closed it shows only the label, so nothing leaks over a shoulder
function Reveal({ i, label, open, onToggle, className, footer, children }: { i: number; label: string; open: boolean; onToggle: () => void; className: string; footer?: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 26, delay: i * 0.05 }}
      className={`relative flex flex-col rounded-3xl ${className}`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex-1 rounded-3xl p-5 md:p-6 text-left outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <span className="flex items-center justify-between text-sm font-semibold opacity-80">
          <span>{label}</span>
          <span className="text-xs">{open ? "Hide" : "Show"}</span>
        </span>
        <AnimatePresence initial={false} mode="wait">
          {open ? (
            <motion.span
              key="v"
              initial={{ opacity: 0, height: 0, filter: "blur(8px)" }}
              animate={{ opacity: 1, height: "auto", filter: "blur(0px)" }}
              exit={{ opacity: 0, height: 0, filter: "blur(8px)" }}
              transition={{ duration: 0.35, ease: EASE }}
              className="block overflow-hidden"
            >
              <span className="block pt-6 text-[44px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">{children}</span>
            </motion.span>
          ) : (
            <motion.span
              key="h"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mt-6 flex gap-1.5"
            >
              {[0, 1, 2, 3].map((k) => (
                <span key={k} className="h-2.5 w-6 rounded-full bg-current opacity-25" />
              ))}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      {footer && <div className="px-5 pb-5 md:px-6 md:pb-6 -mt-2">{footer}</div>}
    </motion.div>
  );
}

export default function BentoHome({
  attendance,
  attendancePercentage,
  marksData,
  ODhoursData,
  hostelData,
  CGPAHidden,
  setCGPAHidden,
  setActiveTab,
  setODhoursIsOpen,
  setGradesDisplayIsOpen,
  ScheduleData,
  setActiveSubTab,
  calendars,
}: Record<string, any>) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const courses = (attendance || []).filter((c) => Number(c.totalClasses) > 0);
  const overall = parseFloat(String(attendancePercentage?.percentage ?? 0)) || 0;
  const [att, held] = String(attendancePercentage?.str || "0/0").split("/").map(Number);
  const tone = statusTone(overall || 100);

  const slotMap = (config as any).slotMap;
  const { holidays, order } = useMemo(() => {
    const results = analyzeAllCalendars(calendars).results;
    return { holidays: holidaySet(results), order: dayOrderMap(results) };
  }, [calendars]);
  const holidayToday = holidays.has(dayKey(now));
  const runsAs = timetableDay(now, order);
  const today = useMemo(() => (holidayToday ? [] : classesOn(courses, slotMap, runsAs)), [attendance, runsAs, holidayToday]);
  const budget = useMemo(() => bunkBudget(courses, slotMap, now, holidays, order), [attendance, nowMin, holidays, order]);
  const exam = useMemo(() => nextExam(ScheduleData?.Schedule, now), [ScheduleData, nowMin]);
  const hasSchedule = !!ScheduleData?.Schedule && Object.values(ScheduleData.Schedule).some((l: any) => l?.length);
  const live = today.find((c) => c.start <= nowMin && nowMin < c.end);
  const next = live || today.find((c) => c.start > nowMin);
  const laterCount = today.filter((c) => c.start > nowMin).length - (live ? 0 : next ? 1 : 0);

  const risk = courses
    .map((c) => {
      const a = Number(c.attendedClasses), t = Number(c.totalClasses);
      const lab = String(c.slotName).startsWith("L");
      const need = Math.ceil((0.75 * t - a) / 0.25);
      return { ...c, pct: (a / t) * 100, need: lab ? Math.ceil(need / 2) : need, lab };
    })
    .filter((c) => c.pct < 75)
    .sort((x, y) => x.pct - y.pct);

  const totalOD = Array.isArray(ODhoursData) ? ODhoursData.reduce((s, d) => s + (d.total || 0), 0) : 0;
  const credits = Number(marksData?.cgpa?.creditsEarned) + Number(marksData?.cgpa?.nonGradedRequirement || 0);

  // Mess: what's on now, or next, from the cached Unmessify file
  const isHosteller = !!hostelData?.hostelInfo?.isHosteller;
  const [meal, setMeal] = useState<{ name: string; items: string; now: boolean } | null>(null);
  useEffect(() => {
    if (!isHosteller) return;
    // same cache key messDisplay writes; public fallback names women's files "W"
    const male = String(hostelData.hostelInfo.gender || "").toLowerCase() === "male";
    const ty = ({ VEG: "V", NON: "N", SPECIAL: "S" } as Record<string, string>)[String(hostelData.hostelInfo.messInfo || "").toUpperCase()] || "V";
    const file = `VITC-${male ? "M" : "F"}-${ty}.json`;
    const pick = (data: any) => {
      const day = new Date().toLocaleDateString("en-US", { weekday: "long" });
      const menu = (data?.list || []).find((d: any) => d.Day === day);
      if (!menu) return;
      const h = nowMin / 60;
      const cur = MEALS.find((m) => m.from <= h && h < m.to);
      const m = cur || MEALS.find((m) => m.from > h) || MEALS[0];
      setMeal({ name: m.key, items: String(menu[m.key] || "").split("\n").map((s) => s.replace(/^\d+\.\s*/, "")).join(" · "), now: !!cur });
    };
    try {
      const cached = localStorage.getItem(file);
      if (cached) return pick(JSON.parse(cached));
    } catch {}
    fetch(asset(`/mess/VITC-${male ? "M" : "W"}-${ty}.json`)).then((r) => r.json()).then(pick).catch(() => {});
  }, [isHosteller, hostelData, nowMin]);

  const [creditsOpen, setCreditsOpenState] = useState(false);
  useEffect(() => setCreditsOpenState(localStorage.getItem("creditsOpen") === "1"), []);
  const setCreditsOpen = (v: boolean) => {
    setCreditsOpenState(v);
    localStorage.setItem("creditsOpen", v ? "1" : "0");
  };

  const week = useMemo(() => weekPlan(courses, slotMap, now, holidays, order), [attendance, now.getDate(), holidays, order]);
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const shownDay = pickedDay ?? Math.max(0, week.findIndex((d) => d.isToday));
  const streak = useMemo(() => attendanceStreak(courses), [attendance]);
  const grades = useMemo(() => {
    const all = gradeNeeded(marksData?.courses);
    // courses still waiting on marks first, then finished ones
    return [...all.filter((c) => c.left > 0), ...all.filter((c) => c.left === 0)];
  }, [marksData]);
  const pending = grades.filter((c) => c.left > 0).length;
  const pctOf = (c: any) => (Number(c.attendedClasses) / Number(c.totalClasses)) * 100;

  const go = (tab: string) => () => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="px-3 md:px-0 pt-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-[34px] md:text-[44px] leading-none tracking-[-0.03em] text-ink-1">
          {now.toLocaleDateString("en-US", { weekday: "long" })}
          <span className="text-blue-500">.</span>
        </h1>
        <p className="text-sm font-semibold text-ink-3 tabular-nums">
          {now.toLocaleDateString("en-US", { day: "numeric", month: "long" })} · {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
        </p>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 md:auto-rows-[minmax(150px,auto)]">
        {/* Overall attendance: the hero tile */}
        <Tile i={0} onClick={go("attendance")} className="col-span-2 md:row-span-2 bg-surface-1 flex flex-col justify-between min-h-[300px]">
          <div className="flex items-center justify-between text-sm font-semibold text-ink-2">
            <span>Overall attendance</span>
            <span className="text-ink-3">&rsaquo;</span>
          </div>
          <div>
            <p className={`text-[84px] md:text-[112px] font-extrabold leading-[0.9] tracking-[-0.05em] tabular-nums ${tone.text}`}>
              <AnimatedNumber value={overall} decimals={1} />
              <span className="text-[0.4em] align-top ml-1">%</span>
            </p>
            <p className="mt-3 text-sm text-ink-2 tabular-nums">
              {att} of {held} classes · {risk.length ? `${risk.length} below 75%` : "all courses safe"}
            </p>
          </div>
          {/* signature strip: one bar per course, height = attendance */}
          <div className="mt-6 flex h-20 items-end gap-1.5">
            {courses.map((c, k) => {
              const p = (Number(c.attendedClasses) / Number(c.totalClasses)) * 100;
              return (
                <motion.span
                  key={c.courseCode + c.slotName}
                  title={`${c.courseTitle} ${p.toFixed(1)}%`}
                  className={`flex-1 rounded-t-md ${statusTone(p).fill}`}
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(p, 6)}%` }}
                  transition={{ delay: 0.3 + k * 0.04, type: "spring", stiffness: 180, damping: 20 }}
                />
              );
            })}
          </div>
        </Tile>

        {/* Next class */}
        <Tile i={1} onClick={go("attendance")} className={`col-span-2 ${live ? "neon-live neon-glow-only overflow-visible! bg-blue-500 text-on-accent" : "bg-surface-1 text-ink-1"}`}>
          <p className={`text-sm font-semibold ${live ? "" : "text-ink-2"}`}>
            {runsAs !== now.getDay() && `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][runsAs]} timetable · `}
            {live ? "In class now" : next ? `Next · in ${next.start - nowMin >= 60 ? `${Math.floor((next.start - nowMin) / 60)} h ` : ""}${(next.start - nowMin) % 60} min` : "Today"}
          </p>
          {next ? (
            <>
              <p className="mt-3 text-[26px] md:text-[30px] font-extrabold leading-tight tracking-[-0.02em]">{next.courseTitle}</p>
              <p className={`mt-2 text-sm font-medium tabular-nums ${live ? "opacity-80" : "text-ink-2"}`}>
                {clock(next.start)}–{clock(next.end)} · {next.slotVenue}
                {laterCount > 0 && ` · ${laterCount} more after`}
              </p>
            </>
          ) : (
            <p className="mt-3 text-[26px] font-extrabold tracking-[-0.02em]">{holidayToday ? "Holiday, no classes" : today.length ? "Done for the day" : "No classes today"}</p>
          )}
        </Tile>

        {/* CGPA */}
        {marksData?.cgpa && (
          <Reveal i={2} label="CGPA" open={!CGPAHidden} onToggle={() => setCGPAHidden(!CGPAHidden)} className="bg-peach text-peach-ink">
            <AnimatedNumber value={Number(marksData.cgpa.cgpa)} decimals={2} />
          </Reveal>
        )}

        {/* OD hours */}
        <Tile i={3} onClick={() => setODhoursIsOpen(true)} className="bg-lilac text-lilac-ink">
          <div className="flex items-center justify-between text-sm font-semibold opacity-80">
            <span>OD hours</span>
            <span>&rsaquo;</span>
          </div>
          <p className="mt-6 text-[44px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
            <AnimatedNumber value={totalOD} />
            <span className="ml-1 text-lg font-semibold opacity-60">/ 40</span>
          </p>
        </Tile>

        {/* Week at a glance */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 240, damping: 26, delay: 0.2 }}
          className="col-span-2 md:col-span-4 rounded-3xl bg-surface-1 p-5 md:p-6 text-ink-1"
        >
          <div className="flex items-center justify-between text-sm font-semibold text-ink-2">
            <span>This week</span>
            <span className="text-ink-3 tabular-nums">
              {week.reduce((n, d) => n + d.classes.length, 0)} classes
            </span>
          </div>
          <div className="mt-4 grid grid-cols-6 gap-1.5 md:gap-3" role="tablist" aria-label="Days this week">
            {week.map((d, k) => {
              const on = k === shownDay;
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setPickedDay(k)}
                  className={`relative flex flex-col items-center gap-2 rounded-2xl px-1 pt-2.5 pb-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 ${on ? "bg-surface-2" : "hover:bg-surface-2/60"} ${d.past && !on ? "opacity-50" : ""}`}
                >
                  <span className={`text-xs font-semibold ${d.isToday ? "text-blue-500" : "text-ink-3"}`}>
                    {d.date.toLocaleDateString("en-US", { weekday: "short" })}
                  </span>
                  <span className={`grid h-9 w-9 place-items-center rounded-full text-base font-extrabold tabular-nums ${d.isToday ? "bg-blue-500 text-on-accent" : ""}`}>
                    {d.date.getDate()}
                  </span>
                  {/* one dot per class, coloured by that course's attendance */}
                  <span className="flex min-h-2 max-w-full flex-wrap justify-center gap-1 px-0.5">
                    {d.holiday ? (
                      <span className="text-[11px] font-semibold text-ink-3">Off</span>
                    ) : (
                      d.classes.map((c: any, j: number) => (
                        <span key={j} className={`h-2 w-2 rounded-full ${statusTone(pctOf(c)).fill}`} />
                      ))
                    )}
                  </span>
                  {d.runsAs !== d.date.getDay() && !d.holiday && (
                    <span className="text-[10px] font-semibold leading-none text-ink-3">
                      as {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.runsAs]}
                    </span>
                  )}
                  {on && <motion.span layoutId="week-pick" className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-blue-500" />}
                </button>
              );
            })}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.ul
              key={shownDay}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="mt-4 divide-y divide-line"
            >
              {week[shownDay]?.holiday ? (
                <li className="py-3 text-sm font-semibold text-ink-3">Holiday, no classes</li>
              ) : week[shownDay]?.classes.length ? (
                week[shownDay].classes.map((c: any, j: number) => {
                  const done = week[shownDay].past || (week[shownDay].isToday && c.end <= nowMin);
                  const on = week[shownDay].isToday && c.start <= nowMin && nowMin < c.end;
                  return (
                    <li key={j} className={`flex items-center gap-3 py-2.5 text-sm ${done ? "opacity-50" : ""} ${on ? "neon-live -mx-2 my-1 rounded-xl px-2" : ""}`}>
                      <span className={`h-2 w-2 shrink-0 rounded-full ${statusTone(pctOf(c)).fill}`} />
                      <span className="w-[92px] shrink-0 font-semibold tabular-nums text-ink-2">
                        {clock(c.start)}–{clock(c.end)}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-bold">
                        {c.courseTitle}
                        {String(c.slotName).startsWith("L") && <span className="ml-1.5 text-xs font-semibold text-ink-3">Lab</span>}
                      </span>
                      <span className="hidden shrink-0 text-ink-3 sm:inline">{c.slotVenue}</span>
                      <span className="shrink-0 font-semibold tabular-nums text-ink-2">{pctOf(c).toFixed(0)}%</span>
                    </li>
                  );
                })
              ) : (
                <li className="py-3 text-sm font-semibold text-ink-3">No classes</li>
              )}
            </motion.ul>
          </AnimatePresence>
        </motion.div>

        {/* At risk */}
        <Tile i={4} onClick={go("attendance")} className={`col-span-2 ${risk.length ? "bg-rose text-rose-ink" : "bg-mint text-mint-ink"}`}>
          <p className="text-sm font-semibold opacity-80">{risk.length ? "Below 75%" : "Attendance"}</p>
          {risk.length ? (
            <ul className="mt-3 space-y-2">
              {risk.slice(0, 3).map((c) => (
                <li key={c.courseCode + c.slotName} className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-bold">
                    {c.courseTitle}
                    {c.lab && <span className="ml-1.5 text-xs font-semibold opacity-70">Lab</span>}
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {c.pct.toFixed(1)}% · attend {c.need}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[26px] font-extrabold tracking-[-0.02em]">Every course is above 75%</p>
          )}
        </Tile>

        {/* Mess */}
        {isHosteller && meal && (
          <Tile i={5} onClick={go("hostel")} className="col-span-2 bg-butter text-butter-ink">
            <div className="flex items-center justify-between text-sm font-semibold opacity-80">
              <span>{meal.now ? `${meal.name} now` : `${meal.name} next`}</span>
              <span>&rsaquo;</span>
            </div>
            <p className="mt-3 line-clamp-3 text-[17px] font-bold leading-7">{meal.items}</p>
          </Tile>
        )}

        {/* Bunk budget */}
        <Tile i={6} onClick={go("attendance")} className={`col-span-2 ${budget.total ? "bg-mint text-mint-ink" : "bg-surface-1 text-ink-1"}`}>
          <div className="flex items-center justify-between text-sm font-semibold opacity-80">
            <span>Skips left this week</span>
            <span>&rsaquo;</span>
          </div>
          {budget.sessions ? (
            <>
              <p className="mt-3 flex items-baseline gap-3">
                <span className="text-[56px] font-extrabold leading-none tracking-[-0.04em] tabular-nums">
                  <AnimatedNumber value={budget.total} />
                </span>
                <span className="text-sm font-semibold opacity-80 tabular-nums">
                  of {budget.sessions} {budget.sessions === 1 ? "class" : "classes"} before Sunday, every course stays above 75%
                </span>
              </p>
              {budget.offDays.length > 0 && (
                <p className="mt-2 text-xs font-semibold opacity-70">
                  {budget.offDays.length > 1 ? "Holidays" : "Holiday"} on{" "}
                  {new Intl.ListFormat("en-GB", { type: "conjunction" }).format(budget.offDays.map((d: Date) => d.toLocaleDateString("en-US", { weekday: "long" })))}, not counted
                </p>
              )}
              <ul className="mt-4 space-y-1.5">
                {budget.courses.slice(0, 5).map((c: any) => (
                  <li key={c.courseCode + c.slotName} className="flex items-center gap-3 text-sm">
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {c.courseTitle}
                      {c.lab && <span className="ml-1.5 text-xs opacity-70">Lab</span>}
                    </span>
                    {/* one pip per class left: filled = safe to skip */}
                    <span className="flex shrink-0 gap-1" aria-label={`${c.skip} of ${c.sessions} skippable`}>
                      {Array.from({ length: c.sessions }, (_, k) => (
                        <span key={k} className={`h-2.5 w-4 rounded-full ${k < c.skip ? "bg-current" : "border border-current opacity-40"}`} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-3 text-[26px] font-extrabold tracking-[-0.02em]">
              {budget.offDays.length ? "Holidays for the rest of the week" : "No classes left this week"}
            </p>
          )}
        </Tile>

        {/* Exam countdown */}
        {hasSchedule && (
          <Tile
            i={7}
            onClick={() => {
              setActiveSubTab("schedule");
              go("exams")();
            }}
            className={`col-span-2 ${exam && exam.days <= 1 ? "bg-blue-500 text-on-accent" : "bg-surface-1 text-ink-1"}`}
          >
            <div className="flex items-center justify-between text-sm font-semibold opacity-80">
              <span>{exam ? `Next exam · ${exam.type}` : "Exams"}</span>
              <span>&rsaquo;</span>
            </div>
            {exam ? (
              <>
                <p className={`mt-3 text-[56px] font-extrabold leading-none tracking-[-0.04em] tabular-nums ${exam.days > 1 ? "text-blue-500" : ""}`}>
                  {exam.live ? "Now" : exam.days === 0 ? "Today" : exam.days === 1 ? "Tomorrow" : (
                    <>
                      <AnimatedNumber value={exam.days} />
                      <span className="ml-2 text-2xl font-bold tracking-normal">days</span>
                    </>
                  )}
                </p>
                <p className="mt-3 text-[20px] font-extrabold leading-tight tracking-[-0.02em]">{exam.courseTitle}</p>
                <p className="mt-1.5 text-sm font-medium opacity-80 tabular-nums">
                  {exam.start.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })}, {exam.start.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  {exam.venue && ` · ${exam.venue}`}
                  {exam.seatNo && ` · Seat ${exam.seatNo}`}
                  {exam.left > 0 && ` · ${exam.left} more in ${exam.type}`}
                </p>
              </>
            ) : (
              <p className="mt-3 text-[26px] font-extrabold tracking-[-0.02em]">No exams coming up</p>
            )}
          </Tile>
        )}

        {/* Grade needed */}
        {grades.length > 0 && (
          <Tile
            i={8}
            onClick={() => {
              setActiveSubTab("marks");
              go("exams")();
            }}
            className="col-span-2 md:col-span-4 bg-surface-1 text-ink-1"
          >
            <div className="flex items-center justify-between text-sm font-semibold text-ink-2">
              <span>{pending ? "Grade needed" : "Grades this semester"}</span>
              <span>&rsaquo;</span>
            </div>
            <ul className="mt-3 divide-y divide-line">
              {grades.slice(0, 6).map((c: any, k: number) => {
                // best grade still in reach, and the next two below it
                const from = c.grades.findIndex((x: any) => x.need !== null);
                const shown = from < 0 ? [] : c.grades.slice(from, from + 3);
                return (
                  <li key={k} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">
                        {c.title}
                        {/lab/i.test(c.type || "") && <span className="ml-1.5 text-xs font-semibold text-ink-3">Lab</span>}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-ink-3 tabular-nums">
                        {c.left === 0
                          ? `${c.scored} of 100, all marks in`
                          : `${c.scored} of ${c.done} so far · ${c.onlyFinalLeft ? "FAT left" : `${c.left} marks left`}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      {c.left === 0 ? (
                        <span className={`rounded-full px-3 py-1 text-sm font-bold ${c.now === "F" ? "bg-rose text-rose-ink" : "bg-mint text-mint-ink"}`}>
                          {c.now} grade
                        </span>
                      ) : shown.length === 0 ? (
                        <span className="rounded-full bg-rose px-3 py-1 text-sm font-bold text-rose-ink">Pass is out of reach</span>
                      ) : (
                        shown.map((x: any) => (
                          <span
                            key={x.g}
                            className={`rounded-full px-3 py-1 text-sm font-bold tabular-nums ${x.need === 0 ? "bg-mint text-mint-ink" : x.need <= 60 ? "bg-mint text-mint-ink" : x.need <= 85 ? "bg-butter text-butter-ink" : "bg-rose text-rose-ink"}`}
                          >
                            {x.g} {x.need === 0 ? "secured" : `${x.need}%${c.onlyFinalLeft ? " in FAT" : ""}`}
                          </span>
                        ))
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-ink-3">Fixed cut-offs: S 90, A 80, B 70, C 60, D 55, E 50, and 40% in FAT to pass. Relative grading can move them.</p>
          </Tile>
        )}

        {/* Streak */}
        {streak.total > 0 && (
          <Tile i={9} onClick={go("attendance")} className="col-span-2 bg-surface-1 text-ink-1">
            <div className="flex items-center justify-between text-sm font-semibold text-ink-2">
              <span>Streak</span>
              <span className="text-ink-3 tabular-nums">Best {streak.best}</span>
            </div>
            <p className="mt-3 flex items-baseline gap-3">
              <span className={`text-[56px] font-extrabold leading-none tracking-[-0.04em] tabular-nums ${streak.current ? "text-blue-500" : ""}`}>
                <AnimatedNumber value={streak.current} />
              </span>
              <span className="text-sm font-semibold text-ink-2">
                {streak.current === 0
                  ? "Missed the last one, the next class starts a new run"
                  : streak.current >= streak.best
                    ? `${streak.current === 1 ? "class" : "classes"} in a row, your best yet`
                    : `${streak.current === 1 ? "class" : "classes"} in a row, ${streak.best - streak.current} to beat your best`}
              </span>
            </p>
            {/* last classes, oldest left: tall = went, short = missed */}
            <div className="mt-5 flex h-10 items-end gap-1" aria-label="Recent classes">
              {streak.recent.map((e: any, k: number) => (
                <motion.span
                  key={k}
                  title={`${e.date.toLocaleDateString("en-US", { day: "numeric", month: "short" })} · ${e.course} · ${e.missed ? "Absent" : e.od ? "On duty" : "Present"}`}
                  className={`flex-1 max-w-3 rounded-full ${e.missed ? "bg-rose-mid" : e.od ? "bg-sky-mid" : "bg-mint-mid"}`}
                  initial={{ height: 0 }}
                  animate={{ height: e.missed ? "35%" : "100%" }}
                  transition={{ delay: 0.3 + k * 0.02, type: "spring", stiffness: 200, damping: 22 }}
                />
              ))}
            </div>
          </Tile>
        )}

        {/* Credits */}
        {Number.isFinite(credits) && credits > 0 && (
          <Reveal
            i={10}
            label="Credits earned"
            open={creditsOpen}
            onToggle={() => setCreditsOpen(!creditsOpen)}
            className="bg-sky text-sky-ink"
            footer={<button type="button" onClick={() => setGradesDisplayIsOpen(true)} className="text-xs font-semibold underline underline-offset-2 opacity-80 hover:opacity-100">Grade history</button>}
          >
            <AnimatedNumber value={credits} />
          </Reveal>
        )}

        {/* Exams shortcut */}
        <Tile i={11} onClick={go("exams")} className={`bg-surface-1 text-ink-1 ${MARKS_SPAN[(streak.total > 0 ? 2 : 0) + (credits > 0 ? 1 : 0)]}`}>
          <div className="flex items-center justify-between text-sm font-semibold text-ink-2">
            <span>Marks and exams</span>
            <span>&rsaquo;</span>
          </div>
          <p className="mt-6 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">
            {marksData?.courses?.length ? `${marksData.courses.length} courses` : "Open"}
          </p>
        </Tile>
      </div>
    </div>
  );
}
