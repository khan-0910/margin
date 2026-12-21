import { useState, useEffect } from "react";
import CourseCard from "./courseCard";
import { motion } from "framer-motion";
import SegmentedTabs from "../../motion/SegmentedTabs";
import { analyzeAllCalendars } from "@/lib/analyzeCalendar";
import { dayOrderMap, timetableDay } from "@/lib/home";
import PopupCard from "./PopupCard";
import config from '../../../../config.json';
import NoContentFound from "../NoContentFound";
import OverallAttendancePredictor from "./overallAttendancePredictor";
import { Button } from "@/components/ui/button";
import TimetableGrid from "./TimetableGrid";
import type { BioMetricItem } from "../../../types/data/attendance";

export default function AttendanceTabs({ data, activeDay, setActiveDay, calendars, decimalValues }) {
  const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const [expandedIdx, setExpandedIdx] = useState(null);
  const [showTimetable, setShowTimetable] = useState(false);
  const [showBiometric, setShowBiometric] = useState(false);
  const slotMap = config.slotMap;

  const dayCardsMap = {};
  days.forEach((day) => (dayCardsMap[day] = []));

  data.attendance.forEach((a) => {
    const slots = a.slotName.split("+");
    slots.forEach((slotName) => {
      const cleanSlot = slotName.trim();
      for (const day of days) {
        if (slotMap[day] && slotMap[day][cleanSlot]) {
          const info = slotMap[day][cleanSlot];
          const pct = parseInt(a.attendancePercentage);
          const cleanCourseCode = a.courseCode;
          const cls = pct < 50 ? "low" : pct < 75 ? "medium" : "high";
          dayCardsMap[day].push({
            ...a,
            courseCode: cleanCourseCode,
            slotName: cleanSlot,
            time: info.time,
            cls,
          });
        }
      }
    });
  });

  function parseTime(timeStr) {
    let [h, m] = timeStr.trim().split(":").map(Number);
    if (h < 8) h += 12;
    return h * 60 + m;
  }

  function getTimeRange(time) {
    const [start, end] = time.split("-").map((t) => t.trim());
    return {
      start: parseTime(start),
      end: parseTime(end),
    };
  }

  for (const day of days) {
    if (!dayCardsMap[day]) dayCardsMap[day] = [];

    dayCardsMap[day].sort((a, b) => {
      const timeA = getTimeRange(a.time);
      const timeB = getTimeRange(b.time);
      if (timeA.start !== timeB.start) return timeA.start - timeB.start;
      return a.slotName.localeCompare(b.slotName, undefined, { numeric: true });
    });

    const merged = [];
    for (let i = 0; i < dayCardsMap[day].length; i++) {
      const current = dayCardsMap[day][i];
      const next = dayCardsMap[day][i + 1];

      if (
        next &&
        current.courseTitle === next.courseTitle &&
        current.courseType === next.courseType &&
        current.faculty === next.faculty &&
        current.cls === next.cls
      ) {
        const currentRange = getTimeRange(current.time);
        const nextRange = getTimeRange(next.time);
        const gapInMinutes = nextRange.start - currentRange.end;

        if (gapInMinutes >= 0 && gapInMinutes <= 5) {
          const mergedSlotName = `${current.slotName}+${next.slotName}`;
          const mergedSlotTime = `${current.time.split("-")[0]}-${next.time.split("-")[1]}`;
          merged.push({
            ...current,
            slotName: mergedSlotName,
            time: mergedSlotTime,
          });
          i++;
        } else {
          merged.push(current);
        }
      } else {
        merged.push(current);
      }
    }

    merged.sort((a, b) => {
      const startA = parseTime(a.time.split("-")[0]);
      const startB = parseTime(b.time.split("-")[0]);
      return startA - startB;
    });

    dayCardsMap[day] = merged.length > 0 ? merged : [];
  }

  const daysWithClasses = days.filter((d) => dayCardsMap[d].length > 0);
  const { results, importantEvents } = analyzeAllCalendars(calendars);

  const today = new Date();
  const todayDate = today.getDate();
  const todayMonth =
    today.toLocaleString("default", { month: "long" }).toUpperCase() +
    " " +
    today.getFullYear();

  const monthData = results.find(
    (m) => m.month === todayMonth && m.year === today.getFullYear()
  );

  const runsToday = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][timetableDay(today, dayOrderMap(results))];
  let isHoliday = false;
  if (monthData) {
    const todayInfo = monthData.days.find((d) => d.date === todayDate);
    if (todayInfo && todayInfo.type === "holiday") {
      isHoliday = true;
    }
  }

  useEffect(() => {
    if (!daysWithClasses.includes(activeDay)) {
      setActiveDay(daysWithClasses[0] || null);
    }
  }, [daysWithClasses]);

  const findEventDate = (searchQuery) => {
    const ev = [...importantEvents.values()].find((e) => {
      if (searchQuery instanceof RegExp) {
        return searchQuery.test(e.event);
      }
      return e.event.toLowerCase().includes(searchQuery.toLowerCase());
    });

    return ev ? ev.formattedDate : null;
  };

  const impDates = {
    cat1Date: findEventDate(/cat[\s\-]*(1|I)\b/i),
    cat2Date: findEventDate(/cat[\s\-]*(2|II)\b/i),
    lidLabDate: findEventDate(/lid.*lab/i),
    lidTheoryDate: findEventDate(/lid.*theory/i),
    midsemStart: findEventDate(/mid\s*term|midsem/i),
  };

  if (daysWithClasses.length === 0) return <NoContentFound />;

  const quietBtn = "inline-flex h-9 items-center gap-2 rounded-[10px] border border-line bg-surface-1 px-3 text-sm text-ink-1 transition-colors duration-150 hover:bg-surface-2 cursor-pointer";

  return (
    // desktop: course cards left, planner right; phone: one column as before
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-3 md:px-0">
        <h2 className="text-2xl text-ink-1">This week</h2>
        <div className="flex gap-2">
          <button onClick={() => setShowTimetable(true)} className={quietBtn}>
            Timetable
          </button>
        </div>
      </div>

      <div className="flex px-3 md:px-0" data-scrollable>
        <SegmentedTabs
          size="sm"
          className="max-w-full overflow-x-auto"
          value={activeDay}
          onChange={setActiveDay}
          options={daysWithClasses.map((d) => ({ value: d, label: d.charAt(0) + d.slice(1).toLowerCase() }))}
        />
      </div>

      <motion.div
        key={activeDay}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3 px-3 md:px-0"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
      >
        {dayCardsMap[activeDay]?.map((a, idx) => (
          <motion.div
            key={idx}
            variants={{
              hidden: { opacity: 0, y: 8 },
              show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
            }}
          >
            <CourseCard
              a={a}
              onClick={() => setExpandedIdx(idx)}
              activeDay={activeDay}
              isHoliday={isHoliday}
              decimalValues={decimalValues}
              runsToday={runsToday}
              bar
            />
            {expandedIdx === idx && (
              <PopupCard
                a={a}
                setExpandedIdx={setExpandedIdx}
                dayCardsMap={dayCardsMap}
                analyzeCalendars={results}
                impDates={impDates}
                decimalValues={decimalValues}
              />
            )}
          </motion.div>
        ))}
      </motion.div>
      <div className="flex px-3 md:px-0">
        <button
          onClick={() => setShowBiometric(true)}
          className={quietBtn}
        >
          <span>Biometric log, last 7 days</span>
        </button>
      </div>
    </div>
      <div className="mt-6 min-w-0 pb-4 lg:sticky lg:top-20 lg:mt-4">
        <OverallAttendancePredictor
          attendanceData={data.attendance}
          analyzeCalendars={results}
          dayCardsMap={dayCardsMap}
          impDates={impDates}
        />
      </div>

      {showTimetable && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-center items-center">
          <div className="relative w-[95%] max-h-[95vh] overflow-y-auto bg-background border border-line rounded-[20px] shadow-[0_8px_24px_rgba(0,0,0,0.08)] p-5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowTimetable(false)}
              className="absolute top-3 right-3 hover:bg-gray-200 dark:hover:bg-slate-700 midnight:hover:bg-gray-900"
            >
              <span className="text-sm font-semibold text-ink-2">Close</span>
            </Button>

            <TimetableGrid attendance={data.attendance} />
          </div>
        </div>
      )}
      {showBiometric && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-center items-center">
          <div className="relative w-[95%] max-h-[95vh] overflow-y-auto bg-background border border-line rounded-[20px] shadow-[0_8px_24px_rgba(0,0,0,0.08)] p-5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowBiometric(false)}
              className="absolute top-3 right-3 hover:bg-gray-200 dark:hover:bg-slate-700 midnight:hover:bg-gray-900"
            >
              <span className="text-sm font-semibold text-ink-2">Close</span>
            </Button>

            <BiometricData biometricData={data.BioMetricData} />
          </div>
        </div>
      )}
    </div>
  );
}

function BiometricData({ biometricData }: { biometricData: BioMetricItem[] }) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  if (!biometricData || biometricData.length === 0) {
    return (
      <div className="text-center text-gray-700 dark:text-gray-200 midnight:text-gray-200">
        No biometric data available.
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Posted":
        return "text-green-600 dark:text-green-400 midnight:text-green-400";

      case "Student Multiple Punch":
        return "text-yellow-600 dark:text-yellow-400 midnight:text-yellow-400";

      case "Student Punched Before Faculty Punched":
        return "text-red-600 dark:text-red-400 midnight:text-red-400";

      case "Punched outside Attendance Hours":
        return "text-red-600 dark:text-red-400 midnight:text-red-400";

      default:
        return "text-gray-600 dark:text-gray-400 midnight:text-gray-400";
    }
  };

  return (
    <div className="mt-3 w-full space-y-5">
      <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100 midnight:text-gray-100 mb-2">
        Biometric Attendance ( Last 7 Days )
      </h2>

      {biometricData.map((day, idx) => (
        <div key={idx} className="overflow-x-auto">
          <div className="py-2 font-semibold text-gray-800 bg-gray-200 dark:bg-gray-800 dark:text-gray-100 midnight:bg-black midnight:text-gray-100">
            {day.date}
          </div>

          {day.biometric.length === 0 ? (
            <div className="p-4 text-center text-sm text-gray-500 dark:text-gray-400 midnight:text-gray-400">
              No punches recorded.
            </div>
          ) : (
            <table data-scrollable className="border-collapse w-full text-center text-sm">
              <tbody>
                {day.biometric.map((punch, i) => (
                  <tr
                    key={i}
                    className="text-gray-800 dark:text-gray-200 midnight:text-gray-200"
                  >
                    <td className="border border-gray-300 dark:border-gray-700 midnight:border-gray-800 px-3 py-2 font-medium whitespace-nowrap">
                      {punch.venue}
                    </td>

                    <td className="border border-gray-300 dark:border-gray-700 midnight:border-gray-800 px-3 py-2">
                      {punch.time}
                    </td>

                    <td className="border border-gray-300 dark:border-gray-700 midnight:border-gray-800 px-3 py-2">
                      <span className={getStatusColor(punch.status)}>
                        {punch.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
    </div>
  );
}