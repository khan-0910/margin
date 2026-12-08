// Run: node src/lib/__checks__/home.check.mjs
import assert from "node:assert/strict";
import { safeSkips, bunkBudget, nextExam, classesOn, holidaySet, dayKey, dayOrderMap, timetableDay, weekPlan, attendanceStreak, gradeNeeded, classStatus, lastPosted, parseDate } from "../home.ts";

const slotMap = {
  MON: { A1: { time: "8:00-8:50" }, L1: { time: "8:00-8:50" }, L2: { time: "8:50-9:40" } },
  TUE: { A1: { time: "8:00-8:50" } },
  WED: { B1: { time: "2:00-2:50" } },
  THU: {}, FRI: { A1: { time: "8:00-8:50" } }, SAT: {}, SUN: {},
};

// safeSkips: a/(t+k) >= .75
assert.equal(safeSkips(8, 10), 0);   // 8/11 = 72.7
assert.equal(safeSkips(9, 10), 2);   // 9/12 = 75
assert.equal(safeSkips(3, 4), 0);
assert.equal(safeSkips(30, 30), 10); // 30/40
assert.equal(safeSkips(5, 10), 0);   // below, never negative
for (let t = 1; t < 60; t++) for (let a = 0; a <= t; a++) {
  const k = safeSkips(a, t);
  if (k > 0) assert.ok(a / (t + k) >= 0.75);
  assert.ok(a / (t + k + 1) < 0.75 || a === 0 && false);
}

// labs merge into one 2-slot session; PM slot after 8 becomes afternoon
const att = [
  { courseCode: "T", slotName: "A1", attendedClasses: 9, totalClasses: 10 },
  { courseCode: "L", slotName: "L1+L2", attendedClasses: 20, totalClasses: 20 },
  { courseCode: "B", slotName: "B1", attendedClasses: 7, totalClasses: 10 },
  { courseCode: "Z", slotName: "A1", attendedClasses: 0, totalClasses: 0 },
];
const mon = classesOn(att, slotMap, 1);
assert.equal(mon.find((c) => c.courseCode === "L").slots, 2);
assert.equal(classesOn(att, slotMap, 3)[0].start, 14 * 60);

// Monday 7am (2026-12-07 is a Monday): T has A1 Mon,Tue,Fri = 3 left, 2 safe -> 2
// L: one session of 2 slots, safe 6 -> 1. B below 75 -> 0 of 1 (Wed)
let b = bunkBudget(att, slotMap, new Date(2026, 11, 7, 7, 0));
const by = (c) => b.courses.find((x) => x.courseCode === c);
assert.equal(by("T").sessions, 3); assert.equal(by("T").skip, 2);
assert.equal(by("L").skip, 1);
assert.equal(by("B").skip, 0); assert.equal(by("B").sessions, 1);
assert.equal(b.total, 3);
assert.equal(by("Z"), undefined); // no classes held -> left out

// Monday 9am: Monday A1 already started, so T has Tue+Fri only
b = bunkBudget(att, slotMap, new Date(2026, 11, 7, 9, 0));
assert.equal(b.courses.find((x) => x.courseCode === "T").sessions, 2);
// Saturday: week is over, nothing left
assert.equal(bunkBudget(att, slotMap, new Date(2026, 11, 12, 10)).sessions, 0);
// Sunday: whole Mon-Sat ahead
assert.equal(bunkBudget(att, slotMap, new Date(2026, 11, 13, 10)).courses.find((x) => x.courseCode === "T").sessions, 3);

// nextExam
const sched = {
  CAT2: [{ courseTitle: "OS", examDate: "10-Dec-2026", examTime: "09:30 AM - 11:00 AM", venue: "AB1" },
         { courseTitle: "DSA", examDate: "08-Dec-2026", examTime: "02:00 PM - 03:30 PM", venue: "AB2" }],
  CAT1: [{ courseTitle: "Old", examDate: "01-Oct-2026", examTime: "09:30 AM - 11:00 AM" }],
  FAT: [],
};
let e = nextExam(sched, new Date(2026, 11, 8, 10));
assert.equal(e.courseTitle, "DSA"); assert.equal(e.days, 0); assert.equal(e.live, false); assert.equal(e.left, 1);
assert.equal(e.start.getHours(), 14);
e = nextExam(sched, new Date(2026, 11, 8, 14, 30));
assert.equal(e.courseTitle, "DSA"); assert.equal(e.live, true);
e = nextExam(sched, new Date(2026, 11, 8, 16));
assert.equal(e.courseTitle, "OS"); assert.equal(e.days, 2); assert.equal(e.left, 0);
assert.equal(nextExam(sched, new Date(2026, 11, 11)), null);
assert.equal(nextExam(undefined, new Date()), null);
// 12 PM edge
e = nextExam({ FAT: [{ examDate: "09-Dec-2026", examTime: "12:15 PM - 03:00 PM" }] }, new Date(2026, 11, 8));
assert.equal(e.start.getHours(), 12); assert.equal(e.type, "FAT"); assert.equal(e.days, 1);
// no examTime: falls back to reporting time + CAT length
e = nextExam({ CAT1: [{ examDate: "09-Dec-2026", reportingTime: "09:00 AM" }] }, new Date(2026, 11, 8));
assert.equal((e.end - e.start) / 60000, 105);
// holidays: shape from analyzeAllCalendars().results
const hol = holidaySet([
  { month: "DECEMBER 2026", year: 2026, days: [
    { date: 8, type: "holiday" }, { date: 9, type: "working" }, { date: 11, type: "holiday" }] },
  { month: "garbage", year: 2026, days: [{ date: 1, type: "holiday" }] },
  { month: "JANUARY 2027", days: [{ date: 1, type: "holiday" }] }, // no year: skipped
]);
assert.equal(hol.size, 2);
assert.ok(hol.has(dayKey(new Date(2026, 11, 8))) && hol.has(dayKey(new Date(2026, 11, 11))));
assert.equal(holidaySet(undefined).size, 0);

// Monday 7am, Tue Dec 8 + Fri Dec 11 off: T keeps only Mon A1 -> 1 session, 1 skip
b = bunkBudget(att, slotMap, new Date(2026, 11, 7, 7, 0), hol);
const T = b.courses.find((x) => x.courseCode === "T");
assert.equal(T.sessions, 1); assert.equal(T.skip, 1);
assert.deepEqual(b.offDays.map((d) => d.getDate()), [8, 11]);
// holiday with no classes that day is not reported (Thu Dec 10 has none)
b = bunkBudget(att, slotMap, new Date(2026, 11, 7, 7, 0), new Set([dayKey(new Date(2026, 11, 10))]));
assert.equal(b.offDays.length, 0); assert.equal(b.total, 3);
// today a holiday after its classes ended: not reported as off
b = bunkBudget(att, slotMap, new Date(2026, 11, 8, 18, 0), new Set([dayKey(new Date(2026, 11, 8))]));
assert.equal(b.offDays.length, 0);
// whole rest of the week off
b = bunkBudget(att, slotMap, new Date(2026, 11, 9, 7), new Set([9, 10, 11, 12].map((d) => dayKey(new Date(2026, 11, d)))));
assert.equal(b.sessions, 0); assert.equal(b.offDays.length, 2);
// Saturday day order
const ord = dayOrderMap([{ month: "DECEMBER 2026", year: 2026, days: [
  { date: 12, events: [{ text: "(Instructional Day / Tuesday Day Order)", type: "Instructional Day" }] },
  { date: 5, events: [{ text: "Instructional Day", category: "LAB FAT /Instructional Day / Friday Day Order" }] },
  { date: 7, events: [{ text: "Instructional Day" }] },
] }]);
assert.equal(ord.get(dayKey(new Date(2026, 11, 12))), 2);
assert.equal(ord.get(dayKey(new Date(2026, 11, 5))), 5);
assert.equal(ord.size, 2);
assert.equal(timetableDay(new Date(2026, 11, 12), ord), 2);
assert.equal(timetableDay(new Date(2026, 11, 7), ord), 1);
assert.equal(timetableDay(new Date(2026, 11, 7)), 1);
// Monday 7am, Sat 12 runs Tuesday: T gets Mon, Tue, Fri, Sat = 4 sessions
b = bunkBudget(att, slotMap, new Date(2026, 11, 7, 7, 0), new Set(), ord);
assert.equal(b.courses.find((x) => x.courseCode === "T").sessions, 4);
// day order + holiday on that Saturday: holiday wins
b = bunkBudget(att, slotMap, new Date(2026, 11, 7, 7, 0), new Set([dayKey(new Date(2026, 11, 12))]), ord);
assert.equal(b.courses.find((x) => x.courseCode === "T").sessions, 3);
// weekPlan: Tue Dec 8 -> Mon 7 .. Sat 12
let w = weekPlan(att, slotMap, new Date(2026, 11, 8, 10));
assert.deepEqual(w.map((d) => d.date.getDate()), [7, 8, 9, 10, 11, 12]);
assert.equal(w[1].isToday, true); assert.equal(w[0].past, true); assert.equal(w[2].past, false);
assert.equal(w[0].classes.length, 3); // T A1 + L lab merged + Z
assert.ok(w[0].classes.some((c) => c.courseCode === "Z")); // no class held yet still shows (new semester)
// Sunday looks at the coming week
w = weekPlan(att, slotMap, new Date(2026, 11, 13, 10));
assert.deepEqual(w.map((d) => d.date.getDate()), [14, 15, 16, 17, 18, 19]);
assert.ok(w.every((d) => !d.isToday && !d.past));
// Monday: starts today; month rollover
w = weekPlan(att, slotMap, new Date(2026, 10, 30, 9));
assert.deepEqual(w.map((d) => d.date.getDate()), [30, 1, 2, 3, 4, 5]);
// holiday + day order
w = weekPlan(att, slotMap, new Date(2026, 11, 8), new Set([dayKey(new Date(2026, 11, 9))]), ord);
assert.equal(w[2].holiday, true); assert.equal(w[2].classes.length, 0);
assert.equal(w[5].runsAs, 2); assert.equal(w[5].classes[0].courseCode, "T");

// streak
const v = (date, status) => ({ date, status });
const s1 = attendanceStreak([
  { courseTitle: "A", slotName: "A1", viewLink: [v("01-Dec-2026", "Present"), v("02-Dec-2026", "Absent"), v("03-Dec-2026", "Present"), v("04-Dec-2026", "On Duty"), v("05-Dec-2026", "Present")] },
  { courseTitle: "B", slotName: "B1", viewLink: [v("30-Nov-2026", "Present"), v("01-Dec-2026", "Present"), v("bad", "Present")] },
]);
assert.equal(s1.total, 7); // bad date dropped
assert.equal(s1.current, 3); // 3rd, 4th (OD), 5th
assert.equal(s1.best, 3); // 30 Nov + 1 Dec x2 = 3, ties
assert.equal(s1.recent.at(-1).date.getDate(), 5);
assert.equal(s1.recent.find((e) => e.od).od, true);
// mixed last day ends the streak at 0
const s2 = attendanceStreak([
  { courseTitle: "A", viewLink: [v("01-Dec-2026", "Present"), v("02-Dec-2026", "Present"), v("03-Dec-2026", "Absent")] },
  { courseTitle: "B", viewLink: [v("03-Dec-2026", "Present")] },
]);
assert.equal(s2.current, 0); assert.equal(s2.best, 2);
assert.equal(attendanceStreak([{ courseTitle: "A" }]).total, 0);
assert.equal(attendanceStreak([]).current, 0);
// recent keeps the last 28, oldest first
const many = Array.from({ length: 40 }, (_, i) => v(`${String((i % 28) + 1).padStart(2, "0")}-${i < 28 ? "Oct" : "Nov"}-2026`, "Present"));
const s3 = attendanceStreak([{ courseTitle: "A", viewLink: many }]);
assert.equal(s3.recent.length, 28); assert.equal(s3.current, 40);
assert.ok(+s3.recent[0].date <= +s3.recent.at(-1).date);
// gradeNeeded
const A = (title, w, mark, scored = "1") => ({ title, weightagePercent: String(w), weightageMark: String(mark), scoredMark: scored });
const need = (c, g) => c.grades.find((x) => x.g === g).need;
// theory, FAT pending: 50 of 60 so far, 40 left
let [g1] = gradeNeeded([{ courseTitle: "OS", assessments: [A("CAT - I", 15, 12), A("CAT - II", 15, 13), A("Assignment", 10, 9), A("Quiz - I", 10, 8), A("Quiz - II", 10, 8)] }]);
assert.equal(g1.done, 60); assert.equal(g1.scored, 50); assert.equal(g1.left, 40); assert.ok(g1.onlyFinalLeft); assert.equal(g1.now, null);
assert.equal(need(g1, "S"), 100); assert.equal(need(g1, "A"), 75); assert.equal(need(g1, "B"), 50);
assert.equal(need(g1, "C"), 40); assert.equal(need(g1, "E"), 40); // FAT pass floor
// strong so far: 58 of 60
[g1] = gradeNeeded([{ courseTitle: "X", assessments: [A("CAT - I", 30, 29), A("CAT - II", 30, 29)] }]);
assert.equal(need(g1, "S"), 80); assert.equal(need(g1, "A"), 55); assert.equal(need(g1, "B"), 40);
// weak: 5 of 60 -> even E needs 113%
[g1] = gradeNeeded([{ courseTitle: "X", assessments: [A("CAT - I", 60, 5)] }]);
assert.ok(g1.grades.every((x) => x.need === null));
// all marks in
[g1] = gradeNeeded([{ courseTitle: "X", assessments: [A("CAT", 60, 50), A("Final Assessment Test", 40, 34.4)] }]);
assert.equal(g1.left, 0); assert.equal(g1.now, "A"); assert.equal(need(g1, "A"), 0); assert.equal(need(g1, "S"), null);
[g1] = gradeNeeded([{ courseTitle: "X", assessments: [A("CAT", 60, 30), A("Final Test", 40, 15)] }]);
assert.equal(g1.now, "F");
// final posted but a 10-mark item still out: no FAT floor, B already secured
[g1] = gradeNeeded([{ courseTitle: "X", assessments: [A("CAT", 50, 40), A("Final Test", 40, 35)] }]);
assert.equal(g1.left, 10); assert.equal(g1.finalPending, false); assert.equal(g1.onlyFinalLeft, false);
assert.equal(need(g1, "S"), null); assert.equal(need(g1, "A"), 50); assert.equal(need(g1, "B"), 0);
// not-yet-marked rows and empty courses are ignored
assert.equal(gradeNeeded([{ courseTitle: "X", assessments: [] }]).length, 0);
assert.equal(gradeNeeded(undefined).length, 0);
[g1] = gradeNeeded([{ courseTitle: "X", assessments: [A("CAT", 30, 25), { title: "CAT - II", weightagePercent: "30", weightageMark: "", scoredMark: "" }] }]);
assert.equal(g1.done, 30); assert.equal(g1.left, 70); assert.equal(g1.onlyFinalLeft, false);
// fractional weights don't leave a phantom 0.000001 left
[g1] = gradeNeeded([{ courseTitle: "X", assessments: [A("a", 33.3, 30), A("b", 33.3, 30), A("c", 33.4, 30)] }]);
assert.equal(g1.left, 0);
// float sums landing just under a cut-off
[g1] = gradeNeeded([{ courseTitle: "X", assessments: [11, 19.9, 16.7, 1.6, 17, 13.8].map((m, i) => A(i === 5 ? "Final Test" : "a" + i, i === 5 ? 40 : 12, m)) }]);
assert.equal(11 + 19.9 + 16.7 + 1.6 + 17 + 13.8 < 80, true); // raw sum is 79.99999999999999
assert.equal(g1.now, "A");
// classStatus: matches the date, reads the status, null when nothing posted
const cs = { viewLink: [{ date: "08-Dec-2025", status: "Present" }, { date: "09-Dec-2025", status: "Absent" }, { date: "10-Dec-2025", status: "On Duty" }] };
assert.equal(classStatus(cs, new Date(2025, 11, 8)), "present");
assert.equal(classStatus(cs, new Date(2025, 11, 9)), "absent");
assert.equal(classStatus(cs, new Date(2025, 11, 10)), "od");
assert.equal(classStatus(cs, new Date(2025, 11, 11)), null);
assert.equal(classStatus({}, new Date()), null);
assert.equal(lastPosted([cs, { viewLink: [{ date: "02-Dec-2025" }] }, {}]), +new Date(2025, 11, 10));
assert.equal(lastPosted(undefined), 0);
// numeric months, as VTOP sends them for some students
assert.equal(+parseDate("07-12-2026"), +new Date(2026, 11, 7));
assert.equal(+parseDate("15-Dec-2025"), +new Date(2025, 11, 15));
assert.equal(classStatus({ viewLink: [{ date: "02-12-2026", status: "Absent" }] }, new Date(2026, 11, 2)), "absent");
assert.equal(parseDate("garbage"), null);
console.log("home checks passed");
