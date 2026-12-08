"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import NoContentFound from "../NoContentFound";

import { useEffect, useState } from "react";

export default function ExamSchedule({ data, handleScheduleFetch }) {
  if (Object.keys(data.Schedule).length === 0) {
    return (
      <div>
        <h1 className="mb-5 flex flex-wrap items-center gap-3 px-3 md:px-0 text-2xl text-ink-1">
          Exam Schedule <button onClick={handleScheduleFetch} className="h-8 px-3 rounded-lg bg-surface-1 text-ink-2 hover:text-ink-1 transition-colors">
            <span className="text-sm font-semibold">Refresh</span>
          </button>
        </h1>
        <NoContentFound />
      </div>
    );
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    setIsIOS(
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !window.MSStream
    );
  }, []);


  const parseExamDate = (dateStr) => {
    if (!dateStr) return null;
    const parts = dateStr.split(/[-/]/);
    if (parts.length === 3) {
      let [d, m, y] = parts;
      d = parseInt(d);
      if (isNaN(d)) return null;

      if (isNaN(m)) {
        const monthNames = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
        const mIndex = monthNames.findIndex((x) => x === m.toLowerCase().slice(0, 3));
        if (mIndex === -1) return null;
        return new Date(y, mIndex, d);
      } else {
        return new Date(y, m - 1, d);
      }
    }
    return new Date(dateStr);
  };

  function computeExamTimes(reportingTimeStr, examDateStr, examType) {
    if (!reportingTimeStr || !examDateStr) return {};

    const [day, monthStr, year] = examDateStr.split(/[-/]/);
    const monthNames = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const month = monthNames.findIndex(m => monthStr.toLowerCase().startsWith(m));

    const [hours, minutes, meridian] = reportingTimeStr.match(/(\d+):(\d+)\s*(AM|PM)/i).slice(1);
    let h = parseInt(hours);
    let m = parseInt(minutes);
    if (meridian.toUpperCase() === "PM" && h !== 12) h += 12;
    if (meridian.toUpperCase() === "AM" && h === 12) h = 0;

    const start = new Date(year, month, day, h, m);

    const duration =
      examType.toUpperCase().includes("CAT") ? 1 * 60 + 45 :
        examType.toUpperCase().includes("FAT") ? 3 * 60 + 30 :
          0;

    const end = new Date(start.getTime() + duration * 60000);

    const fmt = (d) =>
      d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

    return {
      startUTC: fmt(start),
      endUTC: fmt(end),
    };
  }


  const generateICSFile = (subjects, examType) => {
    const events = subjects
      .filter((s) => s.reportingTime && s.examSession)
      .map((subj) => {
        const { startUTC, endUTC } = computeExamTimes(subj.reportingTime, subj.examDate, examType);
        const uid = crypto.randomUUID();
        const dtstamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

        return [
          "BEGIN:VEVENT",
          `SUMMARY:${subj.courseTitle} (${examType})`,
          `DESCRIPTION:${subj.courseCode} — ${subj.reportingTime} @ ${subj.venue == "-" ? "TBA" : subj.venue}`,
          `LOCATION:${subj.venue == "-" ? "TBA" : subj.venue}`,
          `UID:${uid}`,
          `DTSTAMP:${dtstamp}`,
          `DTSTART:${startUTC}`,
          `DTEND:${endUTC}`,
          "END:VEVENT",
        ].join("\n");
      })
      .join("\n\n");

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Margin//Schedule Export//EN",
      events,
      "END:VCALENDAR",
    ].join("\n");


    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    return URL.createObjectURL(blob);
  };

  const todayExams = Object.entries(data.Schedule)
    .flatMap(([examType, subjects]) =>
      subjects.filter((subj) => {
        const examDate = parseExamDate(subj.examDate);
        return examDate && examDate.getTime() === today.getTime();
      }).map((subj) => ({ ...subj, examType }))
    );

  const compareExamDates = (left, right) => {
    const leftDate = parseExamDate(left.examDate);
    const rightDate = parseExamDate(right.examDate);

    if (!leftDate && !rightDate) return 0;
    if (!leftDate) return 1;
    if (!rightDate) return -1;

    const dateDiff = leftDate.getTime() - rightDate.getTime();
    if (dateDiff !== 0) return dateDiff;

    return `${left.examTime ?? ""} ${left.courseCode ?? ""}`.localeCompare(
      `${right.examTime ?? ""} ${right.courseCode ?? ""}`
    );
  };

  const sortedTodayExams = [...todayExams].sort(compareExamDates);


  return (
    <div className="space-y-6 p-2">
      <h1 className="mb-5 flex flex-wrap items-center gap-3 px-3 md:px-0 text-2xl text-ink-1">
        Exam Schedule <button onClick={handleScheduleFetch} className="h-8 px-3 rounded-lg bg-surface-1 text-ink-2 hover:text-ink-1 transition-colors">
          <span className="text-sm font-semibold">Refresh</span>
        </button>
      </h1>

      {sortedTodayExams.length > 0 && (
        <div className="bg-green-100 dark:bg-green-700/40 midnight:bg-green-800/40 
                  rounded-xl p-4 shadow mb-6 border border-green-300 
                  dark:border-green-600 midnight:border-green-700">

          <div className="space-y-6">
            {sortedTodayExams.map((exam, i) => (
              <div
                key={i}
                className="grid grid-cols-2 lg:grid-cols-3 gap-4
                     bg-white/40 dark:bg-black/20 midnight:bg-black/20
                     p-4 rounded-lg border border-green-200 
                     dark:border-green-600/40 midnight:border-green-700/40"
              >
                <div>
                  <p className="font-semibold">Course:</p>
                  <p>{exam.courseCode} — {exam.courseTitle}</p>
                </div>

                <div>
                  <p className="font-semibold">Exam Time:</p>
                  <p>{exam.examTime}</p>
                </div>

                <div>
                  <p className="font-semibold">Session:</p>
                  <p>{exam.examSession}</p>
                </div>

                <div>
                  <p className="font-semibold">Reporting Time:</p>
                  <p>{exam.reportingTime}</p>
                </div>

                <div>
                  <p className="font-semibold">Venue:</p>
                  <p>{exam.venue}</p>
                </div>

                <div>
                  <p className="font-semibold">Seat:</p>
                  <p>{exam.seatLocation === "-" && exam.seatNo && exam.seatNo !== "-"
                    ? calculateSeatLocation(exam.seatNo, exam.courseTitle)
                    : exam.seatLocation}, #{exam.seatNo}</p>
                </div>

              </div>
            ))}
          </div>
        </div>
      )}

      {Object.entries(data.Schedule).map(([examType, subjects]) => {
        const sortedSubjects = [...subjects].sort(compareExamDates);
        const hasCalendarData = sortedSubjects.some((s) => s.examSession && s.reportingTime);
        const icsUrl = hasCalendarData ? generateICSFile(sortedSubjects, examType) : null;

        return (
          <div
            key={examType}
            className="card-soft p-4 mx-3 md:mx-0"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-blue-700 dark:text-blue-400 midnight:text-white">
                {examType}
              </h2>

              {hasCalendarData && isIOS && (
                <div className="flex gap-2">
                  <a
                    href={icsUrl}
                    download={`${examType}_Schedule_iOS.ics`}
                    className="bg-yellow-500 hover:bg-yellow-600 text-black px-3 py-1.5 rounded-md text-sm font-medium"
                  >
                    Add to Calendar
                  </a>
                </div>
              )}
            </div>

            <div data-scrollable className="overflow-x-auto">
              <Table className="bg-transparent">
                <TableHeader>
                  <TableRow>
                    <TableHead className="midnight:text-gray-200">Course Code</TableHead>
                    <TableHead className="midnight:text-gray-200">Course Title</TableHead>
                    <TableHead className="midnight:text-gray-200">Exam Time</TableHead>
                    <TableHead className="midnight:text-gray-200">Venue</TableHead>
                    <TableHead className="midnight:text-gray-200">Seat Location</TableHead>
                    <TableHead className="midnight:text-gray-200">Slot</TableHead>
                    <TableHead className="midnight:text-gray-200">Exam Date</TableHead>
                    <TableHead className="midnight:text-gray-200">Session</TableHead>
                    <TableHead className="midnight:text-gray-200">Reporting Time</TableHead>
                    <TableHead className="midnight:text-gray-200">Seat No</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedSubjects.map((subj, idx) => {
                    const examDate = parseExamDate(subj.examDate);
                    const isPast = examDate && examDate < today;
                    const isToday =
                      examDate && examDate.getTime() === today.getTime();

                    let rowClass =
                      "odd:bg-surface-2/50";

                    if (isPast)
                      rowClass +=
                        " opacity-60 line-through hover:opacity-75 cursor-not-allowed";
                    else if (isToday)
                      rowClass +=
                        " !bg-green-100 dark:!bg-green-600/40 midnight:!bg-green-700/50 !text-green-900 dark:!text-green-200";

                    return (
                      <TableRow key={idx} className={rowClass}>
                        <TableCell className="text-center text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.courseCode}
                        </TableCell>
                        <TableCell className="text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.courseTitle}
                        </TableCell>
                        <TableCell className="text-center text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.examTime}
                        </TableCell>
                        <TableCell className="text-center text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.venue}
                        </TableCell>
                        <TableCell className="text-center text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.seatLocation === "-" && subj.seatNo && subj.seatNo !== "-"
                            ? calculateSeatLocation(subj.seatNo, subj.courseTitle)
                            : subj.seatLocation}
                        </TableCell>
                        <TableCell className="text-center text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.slot}
                        </TableCell>
                        <TableCell className="text-center text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.examDate}
                        </TableCell>
                        <TableCell className="text-center text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.examSession}
                        </TableCell>
                        <TableCell className="text-center text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.reportingTime}
                        </TableCell>
                        <TableCell className="text-center text-slate-900 dark:text-slate-200 midnight:text-gray-100">
                          {subj.seatNo}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function calculateSeatLocation(seatNo: string, courseTitle: string): string {
  const n = Number(seatNo);
  if (isNaN(n) || n <= 0) return "-";
  if (courseTitle.startsWith("Qualitative") || courseTitle.startsWith("Quantitative") || courseTitle.startsWith("French") || courseTitle.startsWith("German") || courseTitle.startsWith("Spanish") || courseTitle.startsWith("Japanese")) {
    return "-";
  }

  const groupIndex = Math.floor((n - 1) / 18);
  const C1 = groupIndex * 2 + 1;
  const C2 = C1 + 1;

  const pos = (n - 1) % 18;
  const row = Math.floor(pos / 2) + 1;

  const col = (pos % 2 === 0) ? C1 : C2;

  return `R${row}C${col}`;
}