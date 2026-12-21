"use client";
import { asset } from "@/lib/basePath";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import config from "../../../config.json";
import AnimatedNumber from "../motion/AnimatedNumber";
import { bunkBudget, classStatus, classesOn, lastPosted, clock, dayKey, dayOrderMap, holidaySet, nextExam, timetableDay, weekPlan } from "@/lib/home";
import { analyzeAllCalendars } from "@/lib/analyzeCalendar";

// Today is a glance: neutral cards, colour only where it carries meaning (status dots, the live class).
const EASE = [0.22, 1, 0.36, 1] as const;
const LABEL = "text-xs font-semibold text-ink-3";
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// what happened to a class that already ended, from VTOP's per-class log
const STATUS = {
  present: { label: "Present", dot: "bg-mint-mid", text: "text-mint-ink" },
  od: { label: "On duty", dot: "bg-sky-mid", text: "text-sky-ink" },
  absent: { label: "Absent", dot: "bg-rose-mid", text: "text-rose-ink" },
  none: { label: "Not held", dot: "bg-ink-3/40", text: "text-ink-3" },
  pending: { label: "Not marked yet", dot: "bg-ink-3/40", text: "text-ink-3" },
} as const;
const MEALS = [
  { key: "Breakfast", from: 7, to: 9.5 },
  { key: "Lunch", from: 12, to: 14.5 },
  { key: "Snacks", from: 16.5, to: 18 },
  { key: "Dinner", from: 19, to: 21.5 },
];

function Card({ className = "", onClick, i, children }: { className?: string; onClick?: () => void; i: number; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE, delay: i * 0.04 }}
      className={`relative flex min-w-0 flex-col card-soft p-4 text-left text-ink-1 outline-none transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-blue-500 md:p-5 ${className}`}
    >
      {children}
    </motion.button>
  );
}

function Head({ label, aside }: { label: string; aside?: React.ReactNode }) {
  return (
    <div className={`flex w-full items-center justify-between gap-2 ${LABEL}`}>
      <span className="truncate">{label}</span>
      <span className="shrink-0 tabular-nums">{aside ?? "›"}</span>
    </div>
  );
}

export default function BentoHome({ attendance, attendancePercentage, hostelData, setActiveTab, ScheduleData, setActiveSubTab, calendars }: Record<string, any>) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const courses = (attendance || []).filter((c: any) => Number(c.totalClasses) > 0);
  const overall = parseFloat(String(attendancePercentage?.percentage ?? 0)) || 0;
  const [att, held] = String(attendancePercentage?.str || "0/0").split("/").map(Number);
  const pctOf = (c: any) => (Number(c.attendedClasses) / Number(c.totalClasses)) * 100;
  // a course with no class held yet still runs; it just has no % to colour by
  // dots stay quiet; only a course under the line gets colour
  const fillOf = (c: any) => (Number(c.totalClasses) > 0 && pctOf(c) < 75 ? "bg-rose-mid" : "bg-ink-3/45");

  const slotMap = (config as any).slotMap;
  const { holidays, order } = useMemo(() => {
    const results = analyzeAllCalendars(calendars).results;
    return { holidays: holidaySet(results), order: dayOrderMap(results) };
  }, [calendars]);
  const holidayToday = holidays.has(dayKey(now));
  const runsAs = timetableDay(now, order);
  const today = useMemo(() => (holidayToday ? [] : classesOn(attendance || [], slotMap, runsAs)), [attendance, runsAs, holidayToday]);
  const budget = useMemo(() => bunkBudget(courses, slotMap, now, holidays, order), [attendance, nowMin, holidays, order]);
  const exam = useMemo(() => nextExam(ScheduleData?.Schedule, now), [ScheduleData, nowMin]);
  const hasSchedule = !!ScheduleData?.Schedule && Object.values(ScheduleData.Schedule).some((l: any) => l?.length);
  const live = today.find((c: any) => c.start <= nowMin && nowMin < c.end);
  const next = live || today.find((c: any) => c.start > nowMin);
  const laterCount = today.filter((c: any) => c.start > nowMin).length - (live ? 0 : next ? 1 : 0);
  const week = useMemo(() => weekPlan(attendance || [], slotMap, now, holidays, order), [attendance, now.getDate(), holidays, order]);
  // ended class -> status; on a past day VTOP has posted (that day or later), no record means it did not run
  const posted = useMemo(() => lastPosted(courses), [attendance]);
  const happened = (c: any, d: { date: Date; isToday: boolean }) => STATUS[classStatus(c, d.date) || (!d.isToday && +d.date <= posted ? "none" : "pending")];
  const ended = (c: any, d: { past: boolean; isToday: boolean }) => d.past || (d.isToday && c.end <= nowMin);
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const shownDay = pickedDay ?? Math.max(0, week.findIndex((d) => d.isToday));

  const risk = courses
    .map((c: any) => {
      const a = Number(c.attendedClasses), t = Number(c.totalClasses);
      const lab = String(c.slotName).startsWith("L");
      const need = Math.ceil((0.75 * t - a) / 0.25);
      return { ...c, pct: (a / t) * 100, need: lab ? Math.ceil(need / 2) : need, lab };
    })
    .filter((c: any) => c.pct < 75)
    .sort((x: any, y: any) => x.pct - y.pct);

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

  const go = (tab: string, sub?: string) => () => {
    if (sub) setActiveSubTab(sub);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const mins = next ? next.start - nowMin : 0;

  return (
    <div className="px-3 pt-6 md:px-0">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="mb-5 flex items-baseline justify-between gap-3 md:mb-6">
        <h1 className="text-[40px] leading-none text-ink-1 md:text-[52px]">
          {DAY_NAMES[now.getDay()]}
          <span className="text-blue-500">.</span>
        </h1>
        <p className="text-xs font-semibold text-ink-3 tabular-nums">
          {now.toLocaleDateString("en-US", { day: "numeric", month: "short" })} · {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
        </p>
      </motion.div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {/* Overall attendance */}
        <Card i={0} onClick={go("attendance")} className="col-span-2 lg:col-span-3">
          <Head label="Overall attendance" />
          <div className="mt-3 flex items-end justify-between gap-4">
            <p className={`figure text-[68px] md:text-[84px] ${overall < 75 ? "text-rose-ink" : "text-ink-1"}`}>
              <AnimatedNumber value={overall} decimals={1} />
              <span className="ml-1 text-[0.42em] text-ink-3">%</span>
            </p>
            <p className={`pb-1.5 text-right text-[13px] font-semibold tabular-nums ${overall < 75 ? "text-rose-ink" : "text-ink-2"}`}>
              {overall >= 75 ? "+" : "−"}{Math.abs(overall - 75).toFixed(1)}
              <span className="block text-[11px] font-medium text-ink-3">{overall >= 75 ? "over the line" : "under the line"}</span>
            </p>
          </div>
          <MarginRuler overall={overall} values={courses.map((c: any) => ({ key: c.courseCode + c.slotName, pct: pctOf(c), title: c.courseTitle }))} />
          <p className="mt-3 text-xs text-ink-2 tabular-nums">
            {att} of {held} classes · {risk.length ? `${risk.length} below 75%` : "all courses safe"}
          </p>
        </Card>

        {/* Next class: neutral, the neon ring marks a live class */}
        <Card i={1} onClick={go("attendance")} className={`col-span-2 lg:col-span-1 ${live ? "neon-live" : ""}`}>
          <Head
            label={`${runsAs !== now.getDay() ? `${DAY_NAMES[runsAs]} timetable · ` : ""}${live ? "In class now" : next ? "Next class" : "Today"}`}
            aside={next && !live ? `in ${mins >= 60 ? `${Math.floor(mins / 60)} h ` : ""}${mins % 60} min` : undefined}
          />
          {next ? (
            <>
              <p className={`font-display mt-2 line-clamp-2 text-[26px] leading-[1.05] ${live ? "text-blue-500" : ""}`}>{next.courseTitle}</p>
              <p className="mt-1 text-xs text-ink-2 tabular-nums">
                {clock(next.start)}–{clock(next.end)} · {next.slotVenue}
                {laterCount > 0 && ` · ${laterCount} more after`}
              </p>
            </>
          ) : (
            <p className="mt-2 text-lg font-bold">{holidayToday ? "Holiday, no classes" : today.length ? "Done for the day" : "No classes today"}</p>
          )}
        </Card>

        {/* This week */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE, delay: 0.08 }}
          className="col-span-2 min-w-0 card-soft p-4 text-ink-1 md:col-span-4 md:p-5"
        >
          <Head label="This week" aside={`${week.reduce((n, d) => n + d.classes.length, 0)} classes`} />
          <div className="mt-3 grid grid-cols-6 gap-1" role="tablist" aria-label="Days this week">
            {week.map((d, k) => {
              const on = k === shownDay;
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setPickedDay(k)}
                  className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl py-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 ${on ? "bg-surface-2" : "hover:bg-surface-2/60"} ${d.past && !on ? "opacity-50" : ""}`}
                >
                  <span className={`text-[11px] font-semibold ${d.isToday ? "text-blue-500" : "text-ink-3"}`}>
                    {d.date.toLocaleDateString("en-US", { weekday: "short" })}
                  </span>
                  <span className={`grid h-7 w-7 place-items-center rounded-full text-sm font-bold tabular-nums ${d.isToday ? "bg-blue-500 text-on-accent" : ""}`}>{d.date.getDate()}</span>
                  <span className="flex min-h-1.5 max-w-full flex-wrap justify-center gap-0.5 px-0.5">
                    {d.holiday ? (
                      <span className="text-[10px] font-semibold text-ink-3">Off</span>
                    ) : (
                      d.classes.map((c: any, j: number) => <span key={j} className={`h-1.5 w-1.5 rounded-full ${ended(c, d) ? happened(c, d).dot : fillOf(c)}`} />)
                    )}
                  </span>
                  {d.runsAs !== d.date.getDay() && !d.holiday && <span className="text-[9px] font-semibold leading-none text-ink-3">as {DAY_NAMES[d.runsAs].slice(0, 3)}</span>}
                </button>
              );
            })}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.ul key={shownDay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="mt-2 divide-y divide-line">
              {week[shownDay]?.holiday ? (
                <li className="py-2.5 text-xs font-semibold text-ink-3">Holiday, no classes</li>
              ) : week[shownDay]?.classes.length ? (
                week[shownDay].classes.map((c: any, j: number) => {
                  const done = ended(c, week[shownDay]);
                  const st = done ? happened(c, week[shownDay]) : null;
                  const on = week[shownDay].isToday && c.start <= nowMin && nowMin < c.end;
                  return (
                    <li key={j} className={`flex items-center gap-2.5 py-2 text-[13px] ${st && (st === STATUS.none || st === STATUS.pending) ? "opacity-60" : ""} ${on ? "neon-live -mx-2 my-1 rounded-xl px-2" : ""}`}>
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${st ? st.dot : fillOf(c)}`} />
                      <span className="w-[84px] shrink-0 font-semibold text-ink-2 tabular-nums">
                        {clock(c.start)}–{clock(c.end)}
                      </span>
                      <span className={`min-w-0 flex-1 truncate font-semibold ${st === STATUS.none ? "line-through decoration-ink-3/60" : ""}`}>
                        {c.courseTitle}
                        {String(c.slotName).startsWith("L") && !/lab/i.test(c.courseTitle) && <span className="ml-1 text-[11px] text-ink-3">Lab</span>}
                      </span>
                      <span className="hidden shrink-0 text-ink-3 sm:inline">{c.slotVenue}</span>
                      {st ? (
                        <span className={`shrink-0 text-xs font-semibold ${st.text}`}>{st.label}</span>
                      ) : (
                        <span className="shrink-0 font-semibold text-ink-2 tabular-nums">{Number(c.totalClasses) > 0 ? `${pctOf(c).toFixed(0)}%` : "New"}</span>
                      )}
                    </li>
                  );
                })
              ) : (
                <li className="py-2.5 text-xs font-semibold text-ink-3">No classes</li>
              )}
            </motion.ul>
          </AnimatePresence>
        </motion.div>

        {/* Skips left this week */}
        <Card i={3} onClick={go("attendance")} className={hasSchedule ? "" : "col-span-2 md:col-span-1"}>
          <Head label="Skips this week" />
          <p className="figure mt-3 text-[48px]">
            <AnimatedNumber value={budget.total} />
          </p>
          <p className="mt-1.5 text-xs text-ink-2">
            {budget.sessions ? `of ${budget.sessions} classes, all stay above 75%` : budget.offDays.length ? "Holidays for the rest of the week" : "No classes left this week"}
          </p>
          {budget.offDays.length > 0 && budget.sessions > 0 && (
            <p className="mt-1 text-[11px] text-ink-3">
              {new Intl.ListFormat("en-GB", { type: "conjunction" }).format(budget.offDays.map((d: Date) => d.toLocaleDateString("en-US", { weekday: "short" })))} off, not counted
            </p>
          )}
        </Card>

        {/* Next exam */}
        {hasSchedule && (
          <Card i={4} onClick={go("exams", "schedule")}>
            <Head label={exam ? `Next exam · ${exam.type}` : "Exams"} />
            {exam ? (
              <>
                <p className={`figure mt-3 text-[48px] ${exam.days <= 1 ? "text-blue-500" : ""}`}>
                  {exam.live ? "Now" : exam.days === 0 ? "Today" : exam.days === 1 ? "Tomorrow" : (
                    <>
                      <AnimatedNumber value={exam.days} />
                      <span className="ml-1.5 font-sans text-sm font-semibold text-ink-3">days</span>
                    </>
                  )}
                </p>
                <p className="mt-1.5 truncate text-xs font-semibold text-ink-1">{exam.courseTitle}</p>
                <p className="truncate text-[11px] text-ink-3 tabular-nums">
                  {exam.start.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })}, {exam.start.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  {exam.venue && ` · ${exam.venue}`}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm font-bold">No exams coming up</p>
            )}
          </Card>
        )}

        {/* Below 75% */}
        {risk.length > 0 && (
          <Card i={5} onClick={go("attendance")} className="col-span-2">
            <Head label="Below 75%" aside={`${risk.length} ›`} />
            <ul className="mt-2 space-y-1.5">
              {risk.slice(0, 3).map((c: any) => (
                <li key={c.courseCode + c.slotName} className="flex items-center gap-2.5 text-[13px]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-mid" />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {c.courseTitle}
                    {c.lab && <span className="ml-1 text-[11px] text-ink-3">Lab</span>}
                  </span>
                  <span className="shrink-0 text-ink-2 tabular-nums">
                    {c.pct.toFixed(0)}% · attend {c.need}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Mess */}
        {isHosteller && meal && (
          <Card i={6} onClick={go("hostel")} className={`col-span-2 ${risk.length ? "" : "md:col-span-2"}`}>
            <Head label={meal.now ? `${meal.name} now` : `${meal.name} next`} />
            <p className="mt-2 line-clamp-2 text-[13px] font-medium leading-5 text-ink-2">{meal.items}</p>
          </Card>
        )}
      </div>
    </div>
  );
}

/** The app's namesake: a ruler with the 75% line, one tick per course, an orange marker for you */
function MarginRuler({ overall, values }: { overall: number; values: { key: string; pct: number; title: string }[] }) {
  const low = Math.min(overall, ...values.map((v) => v.pct));
  const lo = Math.max(0, Math.min(50, Math.floor((low - 5) / 10) * 10));
  const x = (p: number) => `${((Math.min(Math.max(p, lo), 100) - lo) / (100 - lo)) * 100}%`;
  const ticks = Array.from({ length: (100 - lo) / 5 + 1 }, (_, k) => lo + k * 5);
  return (
    <div className="relative mt-4 h-11" aria-label={`Overall ${overall.toFixed(1)}%, the line is 75%`}>
      <span className="absolute inset-x-0 top-[22px] h-px bg-line" />
      {ticks.map((t) => (
        <span key={t} className={`absolute w-px -translate-x-1/2 ${t === 75 ? "top-[10px] h-[25px] bg-ink-3" : t % 10 === 0 ? "top-[18px] h-[9px] bg-ink-3/40" : "top-[20px] h-[5px] bg-ink-3/25"}`} style={{ left: x(t) }} />
      ))}
      {[lo, 75, 100].map((t) => (
        <span key={t} className={`absolute top-[34px] -translate-x-1/2 text-[10px] tabular-nums ${t === 75 ? "font-semibold text-ink-2" : "text-ink-3"}`} style={{ left: x(t) }}>{t}</span>
      ))}
      {values.map((v, k) => (
        <motion.span
          key={v.key}
          title={`${v.title} · ${v.pct.toFixed(0)}%`}
          className={`absolute top-[19px] h-[7px] w-[7px] -translate-x-1/2 rounded-full ring-2 ring-surface-1 ${v.pct < 75 ? "bg-rose-mid" : "bg-ink-2/70"}`}
          style={{ left: x(v.pct) }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.35 + k * 0.04, type: "spring", stiffness: 500, damping: 24 }}
        />
      ))}
      <motion.span
        className="absolute top-[6px] h-[33px] w-[3px] -translate-x-1/2 rounded-full bg-blue-500"
        initial={{ left: x(75), opacity: 0 }}
        animate={{ left: x(overall), opacity: 1 }}
        transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
      />
    </div>
  );
}
