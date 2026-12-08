// Pure helpers for the Today board. No React here so they can be checked with plain node.

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

type SlotMap = Record<string, Record<string, { time: string }>>;

// "8:00-8:50" style slot times; hours before 8 are afternoon
export const toMin = (t: string) => {
  let [h, m] = t.trim().split(":").map(Number);
  if (h < 8) h += 12;
  return h * 60 + (m || 0);
};

export const clock = (min: number) => {
  const h = Math.floor(min / 60);
  return `${h > 12 ? h - 12 : h}:${String(min % 60).padStart(2, "0")}`;
};

const key = (c: any) => `${c.courseCode}|${c.slotName}`;

/** Sessions on a weekday (0 = Sunday), back-to-back slots of one course merged; `slots` = classes it counts as */
export function classesOn(attendance: any[], slotMap: SlotMap, day: number) {
  const map = slotMap?.[DAYS[day]] || {};
  const list: any[] = [];
  attendance.forEach((a) =>
    String(a.slotName || "").split("+").forEach((s) => {
      const info = map[s.trim()];
      if (info) {
        const [st, en] = info.time.split("-");
        list.push({ ...a, start: toMin(st), end: toMin(en), slots: 1 });
      }
    })
  );
  list.sort((x, y) => x.start - y.start);
  return list.reduce((out, c) => {
    const last = out.findLast((o: any) => key(o) === key(c));
    if (last && c.start - last.end <= 10) {
      last.end = c.end;
      last.slots += 1;
    } else out.push({ ...c });
    return out;
  }, [] as any[]);
}

/** Most classes you can miss and still sit at or above 75%: largest k with a/(t+k) >= 0.75 */
export const safeSkips = (attended: number, total: number) => Math.max(0, Math.floor((4 * attended - 3 * total) / 3));

export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Holiday days from analyzeAllCalendars().results, as dayKey strings. Months the calendar lacks stay "working". */
export function holidaySet(results: any[] | undefined) {
  const out = new Set<string>();
  (results || []).forEach((m) => {
    const name = String(m?.month || "").toLowerCase();
    const mi = MONTHS.findIndex((x) => name.includes(x));
    const year = Number(m?.year);
    if (mi < 0 || !year) return;
    (m.days || []).forEach((d: any) => {
      if (String(d?.type).toLowerCase() === "holiday") out.add(dayKey(new Date(year, mi, Number(d.date))));
    });
  });
  return out;
}

const WEEKDAY = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** Days that run another weekday's timetable ("Instructional Day / Thursday Day Order"): dayKey -> weekday index */
export function dayOrderMap(results: any[] | undefined) {
  const out = new Map<string, number>();
  (results || []).forEach((m) => {
    const mi = MONTHS.findIndex((x) => String(m?.month || "").toLowerCase().includes(x));
    const year = Number(m?.year);
    if (mi < 0 || !year) return;
    (m.days || []).forEach((d: any) => {
      for (const e of d?.events || []) {
        const hit = `${e?.text || ""} ${e?.category || ""}`.match(/(monday|tuesday|wednesday|thursday|friday|saturday)\s+day\s*order/i);
        if (hit) {
          out.set(dayKey(new Date(year, mi, Number(d.date))), WEEKDAY.indexOf(hit[1].toLowerCase()));
          break;
        }
      }
    });
  });
  return out;
}

/** Weekday whose timetable runs on this date */
export const timetableDay = (date: Date, order?: Map<string, number>) => order?.get(dayKey(date)) ?? date.getDay();

/**
 * How many sessions left this week (now until Saturday night) can be skipped while every course stays >= 75%.
 * Conservative: assumes you skip and nothing else changes. Days in `holidays` have no classes.
 */
export function bunkBudget(attendance: any[], slotMap: SlotMap, now: Date, holidays: Set<string> = new Set(), order?: Map<string, number>) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const left = new Map<string, any[]>();
  const offDays: Date[] = [];
  for (let d = 0; d < 7; d++) {
    const day = (now.getDay() + d) % 7;
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
    const classes = classesOn(attendance, slotMap, timetableDay(date, order));
    if (holidays.has(dayKey(date))) {
      if (classes.length && (d > 0 || classes.some((c: any) => c.start > nowMin))) offDays.push(date);
      if (day === 6) break;
      continue;
    }
    classes
      .filter((c: any) => d > 0 || c.start > nowMin)
      .forEach((c: any) => left.set(key(c), [...(left.get(key(c)) || []), c]));
    if (day === 6) break;
  }
  const courses = attendance
    .filter((c) => Number(c.totalClasses) > 0)
    .map((c) => {
      const sessions = left.get(key(c)) || [];
      let room = safeSkips(Number(c.attendedClasses), Number(c.totalClasses));
      let skip = 0;
      for (const s of sessions) {
        if (s.slots > room) break;
        room -= s.slots;
        skip++;
      }
      return { ...c, lab: String(c.slotName).startsWith("L"), sessions: sessions.length, skip };
    })
    .filter((c) => c.sessions > 0);
  return {
    total: courses.reduce((s, c) => s + c.skip, 0),
    sessions: courses.reduce((s, c) => s + c.sessions, 0),
    courses: courses.sort((x, y) => y.skip - x.skip || x.sessions - y.sessions),
    offDays,
  };
}

// "15-Dec-2025" or "07-12-2026" (VTOP uses both)
export const parseDate = (s: string) => {
  const [d, mon, y] = String(s).split(/[-/]/);
  const m = /^\d+$/.test(mon) ? Number(mon) - 1 : MONTHS.findIndex((x) => String(mon).toLowerCase().startsWith(x));
  return m < 0 ? null : new Date(Number(y), m, Number(d));
};

const at = (date: Date, t: string) => {
  const hit = String(t).match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!hit) return null;
  let h = Number(hit[1]) % 12;
  if (hit[3].toUpperCase() === "PM") h += 12;
  const out = new Date(date);
  out.setHours(h, Number(hit[2]), 0, 0);
  return out;
};

const LABEL: Record<string, string> = { CAT1: "CAT 1", CAT2: "CAT 2", FAT: "FAT" };

/** Next exam that has not ended yet, from schedule.Schedule = { CAT1: [...], CAT2: [...], FAT: [...] } */
export function nextExam(schedule: Record<string, any[]> | undefined, now: Date) {
  const all = Object.entries(schedule || {}).flatMap(([type, list]) =>
    (Array.isArray(list) ? list : []).flatMap((e) => {
      const day = parseDate(e.examDate);
      if (!day) return [];
      const [from, to] = String(e.examTime || e.reportingTime || "").split("-");
      const start = at(day, from) || day;
      // no end time given: CAT runs 1h45, FAT 3h30, same as the schedule page
      const end = (to && at(day, to)) || new Date(start.getTime() + (type.startsWith("CAT") ? 105 : 210) * 60000);
      return [{ ...e, type: LABEL[type] || type, start, end }];
    })
  );
  const upcoming = all.filter((e) => e.end > now).sort((a, b) => +a.start - +b.start);
  if (!upcoming.length) return null;
  const e = upcoming[0];
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((midnight(e.start) - midnight(now)) / 86400000);
  return { ...e, days, live: e.start <= now, left: upcoming.filter((x) => x.type === e.type).length - 1 };
}

/** Mon..Sat of the current week (Sunday looks ahead to the coming week), each with its classes */
export function weekPlan(attendance: any[], slotMap: SlotMap, now: Date, holidays: Set<string> = new Set(), order?: Map<string, number>) {
  const back = now.getDay() === 0 ? -1 : now.getDay() - 1;
  return Array.from({ length: 6 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back + i);
    const holiday = holidays.has(dayKey(date));
    const runsAs = timetableDay(date, order);
    return {
      date,
      runsAs,
      holiday,
      isToday: dayKey(date) === dayKey(now),
      past: date < new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      classes: holiday ? [] : classesOn(attendance.filter((c) => Number(c.totalClasses) > 0), slotMap, runsAs),
    };
  });
}

/**
 * Attendance streak from every course's viewLink history ({date: "15-Dec-2025", status}).
 * On Duty counts as attended. Classes on one day have no order, so a day with any absence ends the streak there.
 */
export function attendanceStreak(attendance: any[]) {
  const all = attendance.flatMap((c) =>
    (Array.isArray(c.viewLink) ? c.viewLink : []).flatMap((v: any) => {
      const date = parseDate(v?.date);
      if (!date) return [];
      const status = String(v?.status || "");
      const missed = /absent/i.test(status);
      const od = /duty|\bod\b/i.test(status);
      return [{ date, missed, od, course: c.courseTitle, lab: String(c.slotName || "").startsWith("L") }];
    })
  );
  all.sort((a, b) => +a.date - +b.date || Number(a.missed) - Number(b.missed));
  // group by day, oldest first
  const days: { date: Date; went: number; missed: number }[] = [];
  for (const e of all) {
    const last = days[days.length - 1];
    if (last && +last.date === +e.date) e.missed ? last.missed++ : last.went++;
    else days.push({ date: e.date, went: e.missed ? 0 : 1, missed: e.missed ? 1 : 0 });
  }
  let best = 0, run = 0;
  for (const d of days) {
    if (d.missed) {
      best = Math.max(best, run);
      run = 0; // presents on a mixed day are not counted, order unknown
    } else run += d.went;
  }
  best = Math.max(best, run);
  return { current: run, best, recent: all.slice(-28), total: all.length };
}

export const GRADE_CUTS = [
  { g: "S", min: 90 },
  { g: "A", min: 80 },
  { g: "B", min: 70 },
  { g: "C", min: 60 },
  { g: "D", min: 55 },
  { g: "E", min: 50 },
];
const FAT_PASS = 40; // % of the final needed to pass at all

/**
 * What each grade needs from the marks not posted yet, on fixed cut-offs (relative grading can move them).
 * VTOP lists an assessment once its mark is in; weights total 100, so 100 - posted weight is what's left.
 * need: % to score across what's left, 0 = already secured, null = out of reach.
 */
export function gradeNeeded(courses: any[]) {
  return (courses || []).flatMap((c) => {
    const posted = (c.assessments || []).filter((a: any) => a && a.weightagePercent != null && String(a.scoredMark ?? "").trim() !== "");
    if (!posted.length) return [];
    const done = posted.reduce((s: number, a: any) => s + (Number(a.weightagePercent) || 0), 0);
    const scored = Math.round(posted.reduce((s: number, a: any) => s + (Number(a.weightageMark) || 0), 0) * 100) / 100; // 89.99999 is 90
    const left = Math.max(0, Math.round((100 - done) * 100) / 100);
    const finalPending = left > 0 && !posted.some((a: any) => /final/i.test(a.title || ""));
    const grades = GRADE_CUTS.map(({ g, min }) => {
      if (left === 0) return { g, need: scored >= min ? 0 : null };
      let need = ((min - scored) / left) * 100;
      if (finalPending) need = Math.max(need, left === 40 ? FAT_PASS : 0);
      need = Math.max(0, Math.ceil(Math.round(need * 1e6) / 1e6)); // 55.00000000000001 is 55
      return { g, need: need > 100 ? null : need };
    });
    const now = left === 0 ? GRADE_CUTS.find((x) => scored >= x.min)?.g || "F" : null;
    return [{ title: c.courseTitle, type: c.courseType, done, scored: Math.round(scored * 10) / 10, left, finalPending, onlyFinalLeft: finalPending && left === 40, grades, now }];
  });
}

/** What VTOP recorded for a course on a date: "present", "absent", "od", or null when nothing is posted */
export function classStatus(course: any, date: Date) {
  const hit = (Array.isArray(course?.viewLink) ? course.viewLink : []).find((v: any) => {
    const d = parseDate(v?.date);
    return d && dayKey(d) === dayKey(date);
  });
  if (!hit) return null;
  const s = String(hit.status || "");
  return /absent/i.test(s) ? "absent" : /duty|\bod\b/i.test(s) ? "od" : "present";
}

/** Newest date VTOP has posted for any course; before it, a class with no record did not run */
export function lastPosted(attendance: any[]) {
  let out = 0;
  for (const c of attendance || []) for (const v of Array.isArray(c?.viewLink) ? c.viewLink : []) out = Math.max(out, +(parseDate(v?.date) || 0));
  return out;
}
