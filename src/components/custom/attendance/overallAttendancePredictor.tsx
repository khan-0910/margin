"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import SegmentedTabs from "../../motion/SegmentedTabs";
import { statusTone } from "../../motion/AttendanceRing";
import AnimatedNumber from "../../motion/AnimatedNumber";

export default function OverallAttendancePredictor({
  attendanceData,
  analyzeCalendars,
  dayCardsMap,
  impDates,
}) {
  const [dateStates, setDateStates] = useState({});
  const [mode, setMode] = useState("LID"); // CAT1, CAT2, LID

  const allWorkingDays = useMemo(() => {
    const fromCalendar = calendarWorkingDays(analyzeCalendars);
    return fromCalendar.length ? fromCalendar : recurringWeekdays(8);
  }, [analyzeCalendars]);

  function calendarWorkingDays(analyzeCalendars) {
    if (!Array.isArray(analyzeCalendars)) return [];

    const monthNames = [
      "january", "february", "march", "april", "may", "june",
      "july", "august", "september", "october", "november", "december"
    ];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return analyzeCalendars.flatMap((monthObj) => {
      const monthStr = monthObj.month?.toLowerCase() || "";
      const year = monthObj.year || new Date().getFullYear();
      const foundMonth = monthNames.find((m) => monthStr.includes(m));
      const mIndex = foundMonth ? monthNames.indexOf(foundMonth) : -1;

      return (monthObj.days || [])
        .filter((d) => d.type?.toLowerCase() === "working")
        .map((d) => {
          const dateObj = mIndex === -1 ? null : new Date(year, mIndex, d.date);
          if (!dateObj || dateObj < today) return null;
          return {
            date: dateObj,
            weekday: d.weekday,
            month: monthObj.month,
            year: monthObj.year,
            events: d.events || [],
          };
        })
        .filter(Boolean);
    });
  }

  const [monthIdx, setMonthIdx] = useState(0);

  const monthsAvailable = Array.from(
    new Set(allWorkingDays.map((d) => `${d.month} ${d.year}`))
  );
  const currentMonth = monthsAvailable[monthIdx];
  const rawCutoff =
    mode === "CAT1"
      ? impDates.cat1Date
      : mode === "CAT2"
        ? impDates.cat2Date
        : mode === "LID"
          ? new Date(
            Math.max(
              impDates.lidLabDate?.getTime?.() || 0,
              impDates.lidTheoryDate?.getTime?.() || 0
            )
          )
          : null;
  const cutoffDate = futureOrNull(rawCutoff);

  // only days on which at least one of your classes recurs
  const classDays = new Set(Object.keys(dayCardsMap || {}).filter((k) => dayCardsMap[k]?.length).map((k) => k.slice(0, 3).toUpperCase()));

  const visibleDays = allWorkingDays.filter((d) => {
    if (!d || !d.date) return false;

    const sameMonth = `${d.month} ${d.year}` === currentMonth;
    if (!sameMonth) return false;
    if (classDays.size && !classDays.has(String(d.weekday || "").slice(0, 3).toUpperCase())) return false;
    if (cutoffDate && d.date > cutoffDate) return false;
    return true;
  });

  const toggleDate = (date) => {
    const time = date.getTime();

    setDateStates((prev) => {
      const effectiveState =
        prev[time] !== undefined
          ? prev[time]
          : attendanceLockDates.has(time)
            ? 2
            : 0;

      const nextState = (effectiveState + 1) % 3;

      return { ...prev, [time]: nextState };
    });
  };

  const resetSelected = () => setDateStates({});

  const attendanceLockDates = useMemo(() => {
    if (!cutoffDate || mode === "LID") return new Set<number>();

    const normalize = (d: Date) => {
      const x = new Date(d);
      x.setHours(0, 0, 0, 0);
      return x.getTime();
    };

    const isThuOrFri = (d: Date) => {
      const day = d.getDay();
      return day === 4 || day === 5;
    };

    const locked = new Set<number>();

    const d1 = new Date(cutoffDate);
    d1.setDate(d1.getDate() - 2);

    const d2 = new Date(cutoffDate);
    d2.setDate(d2.getDate() - 1);

    if (isThuOrFri(d1)) locked.add(normalize(d1));
    if (isThuOrFri(d2)) locked.add(normalize(d2));

    return locked;
  }, [cutoffDate, mode]);

  const predictions = useMemo(() => {
    return attendanceData
      .filter((c) => c.slotName != "NILL")
      .map((c) => {
        const attended = parseInt(c.attendedClasses);
        const total = parseInt(c.totalClasses);
        const isLab = c.courseCode.endsWith("(L)");
        let effectiveCutoff = null;

        if (mode === "CAT1") {
          effectiveCutoff = impDates.cat1Date;
        } else if (mode === "CAT2") {
          effectiveCutoff = impDates.cat2Date;
        } else if (mode === "LID") {
          effectiveCutoff = isLab
            ? impDates.lidLabDate
            : impDates.lidTheoryDate;
        }
        effectiveCutoff = futureOrNull(effectiveCutoff);

        const filteredDays = allWorkingDays.filter(
          (d) => !effectiveCutoff || d.date <= effectiveCutoff
        );

        const { futureCount } = countFutureClassesForCourse(
          c.courseCode,
          dayCardsMap,
          filteredDays,
          dateStates,
          effectiveCutoff,
          attendanceLockDates
        );
        const missed = countMissedClassesForCourse(
          c.courseCode,
          dayCardsMap,
          dateStates,
          filteredDays,
          cutoffDate,
          attendanceLockDates
        );

        const effectiveFuture = isLab ? futureCount * 2 : futureCount;
        const effectiveMissed = effectiveFuture > 0 ? (isLab ? missed * 2 : missed) : 0;

        const predictedAttended = attended + (effectiveFuture - effectiveMissed);
        const predictedTotal = total + effectiveFuture;
        const predictedPercent = (
          (predictedAttended / predictedTotal) * 100
        ).toFixed(1);

        return { ...c, predictedAttended, predictedTotal, predictedPercent };
      });
  }, [
    dateStates,
    attendanceData,
    allWorkingDays,
    dayCardsMap,
    mode,
    impDates
  ]);

  const sum = (arr, k) => arr.reduce((t, p) => t + (parseInt(p[k]) || 0), 0);
  const totalAttended = sum(predictions, "predictedAttended");
  const totalClasses = sum(predictions, "predictedTotal");
  const overallAvg = totalClasses > 0 ? (totalAttended / totalClasses) * 100 : 0;
  const nowAvg = (() => {
    const t = sum(predictions, "totalClasses");
    return t ? (sum(predictions, "attendedClasses") / t) * 100 : 0;
  })();
  const changed = Object.keys(dateStates).length > 0;

  const buttonOptions = [impDates.cat1Date > new Date() ? "CAT1" : null, impDates.cat2Date > new Date() ? "CAT2" : null, impDates.lidLabDate > new Date() || impDates.lidTheoryDate > new Date() ? "LID" : null].filter(Boolean);
  const LABEL = { CAT1: "CAT I", CAT2: "CAT II", LID: "Last day" };
  const STATE = [
    { label: "Attending", cls: "bg-surface-2 text-ink-1 hover:bg-mint hover:text-mint-ink" },
    { label: "Not attending", cls: "bg-rose text-rose-ink" },
    { label: "Ignored", cls: "bg-surface-2/40 text-ink-3 line-through" },
  ];
  const smallBtn = "h-8 rounded-lg px-3 text-xs font-semibold text-ink-2 transition-colors hover:text-ink-1 hover:bg-surface-2 disabled:opacity-40 disabled:pointer-events-none";

  return (
    <section className="card-soft mx-3 md:mx-0 p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl text-ink-1">Plan your classes</h2>
          <p className="mt-1 text-sm text-ink-2">Tap a date to mark it not attending, tap again to ignore it</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-ink-3">Overall {changed ? "after this" : "if you attend all"}</p>
          <p className={`text-3xl font-extrabold tabular-nums ${statusTone(overallAvg).text}`}><AnimatedNumber value={overallAvg} decimals={1} duration={0.35} suffix="%" /></p>
          <p className="text-xs text-ink-3 tabular-nums">now {nowAvg.toFixed(1)}%</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {buttonOptions.length > 1 ? (
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-xs font-semibold text-ink-3">Till</span>
            <SegmentedTabs size="sm" value={mode} onChange={setMode} options={buttonOptions.map((t) => ({ value: t, label: LABEL[t] }))} />
          </div>
        ) : <span />}
        <div className="flex items-center gap-1">
          <button className={smallBtn} disabled={monthIdx === 0} onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}>Prev</button>
          <p className="min-w-[88px] whitespace-nowrap text-center text-sm font-bold capitalize text-ink-1">{(currentMonth || "").toLowerCase()}</p>
          <button className={smallBtn} disabled={monthIdx >= monthsAvailable.length - 1} onClick={() => setMonthIdx((i) => Math.min(monthsAvailable.length - 1, i + 1))}>Next</button>
          <button className={smallBtn} disabled={!changed} onClick={resetSelected}>Reset</button>
        </div>
      </div>

      {visibleDays.length === 0 ? (
        <p className="mt-4 rounded-xl bg-surface-2 py-6 text-center text-sm text-ink-3">No classes left to plan</p>
      ) : (
        <div className="mt-4 grid grid-cols-5 sm:grid-cols-7 md:grid-cols-10 gap-2">
          {visibleDays.map((d) => {
            const time = d.date.getTime();
            const state = dateStates[time] ?? (attendanceLockDates.has(time) ? 2 : 0);
            const isToday = d.date.toDateString() === new Date().toDateString();
            return (
              <motion.button
                key={time}
                type="button"
                whileTap={{ scale: 0.92 }}
                animate={{ scale: state === 1 ? 1.05 : 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
                onClick={() => toggleDate(d.date)}
                title={STATE[state].label}
                className={`flex min-w-0 flex-col items-center gap-0.5 rounded-xl py-2 transition-colors duration-150 ${STATE[state].cls} ${isToday ? "ring-2 ring-blue-500" : ""}`}
              >
                <span className="text-base font-bold tabular-nums">{d.date.getDate()}</span>
                <span className="text-[10px] font-semibold opacity-70">{d.date.toLocaleDateString("en-US", { weekday: "short" })}</span>
              </motion.button>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-3">
        {STATE.map((st, i) => (
          <span key={i} className="inline-flex items-center gap-1.5">
            <span className={`h-3 w-3 rounded ${i === 0 ? "bg-surface-2 ring-1 ring-line" : i === 1 ? "bg-rose-mid" : "bg-surface-2/40 ring-1 ring-line"}`} />
            {st.label}
          </span>
        ))}
      </div>

      {/* compact list like UniCC: course, count, prediction, change */}
      <div data-scrollable className="mt-5 max-h-72 overflow-y-auto rounded-xl bg-surface-2/50 px-3">
        <ul className="divide-y divide-line">
          {predictions.map((p, k) => {
            const pct = Number(p.predictedPercent) || 0;
            const now = p.totalClasses ? (p.attendedClasses / p.totalClasses) * 100 : 0;
            const diff = pct - now;
            const t = statusTone(pct);
            return (
              <motion.li
                key={p.courseCode + p.slotName}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: k * 0.03, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-2.5 py-2.5 text-sm"
              >
                <motion.span layout className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${t.fill}`} />
                <span className="min-w-0 flex-1 truncate text-ink-1">
                  {p.courseTitle}
                  {String(p.slotName).startsWith("L") && !/lab/i.test(p.courseTitle) && <span className="ml-1.5 text-xs text-ink-3">Lab</span>}
                </span>
                <span className="hidden shrink-0 text-xs text-ink-3 tabular-nums sm:inline">{p.predictedAttended}/{p.predictedTotal}</span>
                <span className={`w-[52px] shrink-0 text-right font-bold tabular-nums transition-colors ${t.text}`}>
                  <AnimatedNumber value={pct} decimals={1} duration={0.35} suffix="%" />
                </span>
                <span className={`w-9 shrink-0 text-right text-[11px] font-semibold tabular-nums ${diff < -0.05 ? "text-rose-ink" : diff > 0.05 ? "text-mint-ink" : "text-ink-3"}`}>
                  {Math.abs(diff) < 0.05 ? "–" : `${diff > 0 ? "+" : "−"}${Math.abs(diff).toFixed(1)}`}
                </span>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** A date in the future, else null (past cutoffs mean "no cutoff"). */
function futureOrNull(d) {
  return d instanceof Date && d > new Date() ? d : null;
}

/** shortcut: when the academic calendar has no future working days, assume Mon to Fri for the next `weeks` weeks */
function recurringWeekdays(weeks) {
  const out = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  for (let i = 0; i < weeks * 7; i++) {
    const day = new Date(d);
    day.setDate(d.getDate() + i);
    const wd = day.getDay();
    if (wd === 0 || wd === 6) continue;
    out.push({
      date: day,
      weekday: day.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
      month: day.toLocaleDateString("en-US", { month: "long" }),
      year: day.getFullYear(),
      events: [],
    });
  }
  return out;
}

function countFutureClassesForCourse(courseCode, dayCardsMap, allWorkingDays, dateStates, cutoffDate, attendanceLockDates) {
  if (!courseCode || !dayCardsMap || !Array.isArray(allWorkingDays))
    return { futureCount: 0, ignoredCount: 0 };

  const normalizeDay = (d) => d.slice(0, 3).toUpperCase();

  const subjectDays = Object.keys(dayCardsMap).filter((day) =>
    dayCardsMap[day].some((c) => c.courseCode === courseCode)
  );
  if (subjectDays.length === 0)
    return { futureCount: 0, ignoredCount: 0 };

  const subjectDaysShort = subjectDays.map(normalizeDay);

  const dayOrderMap = {
    monday: "MON",
    tuesday: "TUE",
    wednesday: "WED",
    thursday: "THU",
    friday: "FRI",
  };

  const ymd = (d) => {
    const dd = new Date(d);
    dd.setHours(0, 0, 0, 0);
    return `${dd.getFullYear()}-${dd.getMonth() + 1}-${dd.getDate()}`;
  };

  const effectiveMap = new Map();
  for (const d of allWorkingDays) {
    if (!d?.date) continue;
    let effectiveDay = normalizeDay(d.weekday || "");
    if (effectiveDay === "SAT" && Array.isArray(d.events) && d.events.length > 0) {
      const found = d.events.find((ev) =>
        /(monday|tuesday|wednesday|thursday|friday)/i.test(ev.text || ev.category || "")
      );
      if (found) {
        const match = (found.text || found.category || "").match(
          /(Monday|Tuesday|Wednesday|Thursday|Friday)/i
        );
        if (match && match[1]) {
          const mapped = dayOrderMap[match[1].toLowerCase()];
          if (mapped) effectiveDay = mapped;
        }
      }
    }
    effectiveMap.set(ymd(d.date), effectiveDay);
  }

  const remainingWorkingDays = allWorkingDays.filter((d) => {
    if (!d || !d.date || isNaN(d.date.getTime?.())) return false;
    if (cutoffDate && d.date > cutoffDate) return false;

    let effectiveDay = normalizeDay(d.weekday || "");
    if (effectiveDay === "SAT" && Array.isArray(d.events) && d.events.length > 0) {
      const found = d.events.find((ev) =>
        /(monday|tuesday|wednesday|thursday|friday)/i.test(ev.text || ev.category || "")
      );
      if (found) {
        const match = (found.text || found.category || "").match(
          /(Monday|Tuesday|Wednesday|Thursday|Friday)/i
        );
        if (match && match[1]) {
          const mapped = dayOrderMap[match[1].toLowerCase()];
          if (mapped) effectiveDay = mapped;
        }
      }
    }

    const time = d.date.getTime();

    const effectiveState =
      dateStates[time] !== undefined
        ? dateStates[time]
        : attendanceLockDates?.has(time)
          ? 2
          : 0;

    return (
      subjectDaysShort.includes(effectiveDay) &&
      effectiveState !== 2
    );

  });

  return { futureCount: remainingWorkingDays.length };
}

function countMissedClassesForCourse(
  courseCode,
  dayCardsMap,
  dateStates,
  allWorkingDays,
  cutoffDate,
  attendanceLockDates
) {
  if (!courseCode || !dayCardsMap || typeof dateStates !== "object") return 0;

  const normalizeDay = (d) => d.slice(0, 3).toUpperCase();

  const subjectDays = Object.keys(dayCardsMap).filter((day) =>
    dayCardsMap[day].some((c) => c.courseCode === courseCode)
  );
  if (subjectDays.length === 0) return 0;

  const subjectDaysShort = subjectDays.map(normalizeDay);
  const dayOrderMap = {
    monday: "MON",
    tuesday: "TUE",
    wednesday: "WED",
    thursday: "THU",
    friday: "FRI",
  };

  const ymd = (d) => {
    const dd = new Date(d);
    dd.setHours(0, 0, 0, 0);
    return `${dd.getFullYear()}-${dd.getMonth() + 1}-${dd.getDate()}`;
  };

  const effectiveMap = new Map();
  for (const d of allWorkingDays) {
    if (!d?.date) continue;
    let effectiveDay = normalizeDay(d.weekday || "");
    if (effectiveDay === "SAT" && Array.isArray(d.events) && d.events.length > 0) {
      const found = d.events.find((ev) =>
        /(monday|tuesday|wednesday|thursday|friday)/i.test(
          ev.text || ev.category || ""
        )
      );
      if (found) {
        const match = (found.text || found.category || "").match(
          /(Monday|Tuesday|Wednesday|Thursday|Friday)/i
        );
        if (match && match[1]) {
          const mapped = dayOrderMap[match[1].toLowerCase()];
          if (mapped) effectiveDay = mapped;
        }
      }
    }
    effectiveMap.set(ymd(d.date), effectiveDay);
  }

  let missed = 0;

  for (const [timestamp, state] of Object.entries(dateStates)) {
    const s = new Date(parseInt(timestamp));
    const key = ymd(s);
    const eff = effectiveMap.get(key);
    if (!eff) continue;
    if (cutoffDate && s > cutoffDate) continue;

    const time = s.getTime();

    const effectiveState =
      dateStates[time] !== undefined
        ? dateStates[time]
        : attendanceLockDates?.has(time)
          ? 2
          : 0;

    if (effectiveState === 1 && subjectDaysShort.includes(eff)) {
      missed++;
    }
  }
  return missed;
}
