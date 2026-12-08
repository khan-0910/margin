"use client";
import SegmentedTabs from "../../motion/SegmentedTabs";
import React, { useMemo, useState, useEffect } from "react";
import { eachDayOfInterval, endOfMonth, getDay } from "date-fns";
import NoContentFound from "../NoContentFound";


const CALENDAR_TYPES = {
    ALL: "General Semester",
    ALL02: "General Flexible",
    ALL03: "General Freshers",
    ALL05: "General LAW",
    ALL06: "Flexible Freshers",
    ALL08: "Cohort LAW",
    ALL11: "Flexible Research",
    WEI: "Weekend Intra Semester",
};

const HOLIDAY_KEYWORDS = [
    "holiday", "pooja", "puja", "ayudha", "diwali", "pongal", "eid", "christmas", "good friday",
    "independence", "republic", "onam", "holi", "ramadan", "ganesh", "maha shivaratri", "vesak",
    "vacation", "term end", "no instructional", "noinstructional", "vinayakar chathurthi", "gandhi jayanthi",
    "thaipoosam", "telugu", "tamil", "ambedkar"
];

function normalize(str = "") {
    return String(str).toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
}

function isHolidayEvent(e) {
    if (!e) return false;
    const type = String(e.type || "").toLowerCase();
    const text = normalize(e.text || "");
    const cat = normalize(e.category || "");
    if (type.includes("holiday")) return true;
    if (type.includes("no instructional")) return true;
    if (cat.includes("no instructional")) return true;
    for (const kw of HOLIDAY_KEYWORDS) {
        if (text.includes(kw) || cat.includes(kw)) return true;
    }
    return false;
}

function isInstructionalEvent(e) {
    if (!e) return false;
    const type = String(e.type || "").toLowerCase();
    const cat = normalize(e.category || "");
    if (type === "instructional day") return true;
    if (cat.includes("working")) return true;
    return false;
}

export default function CalendarView({ calendars, calendarType, handleCalendarFetch }) {
    const safeCalendars = useMemo(() => {
        if (!calendars) return [];
        if (Array.isArray(calendars)) return calendars;
        if (calendars.calendars) return calendars.calendars;
        return [calendars];
    }, [calendars]);

    const [activeIdx, setActiveIdx] = useState(() => {
        if (typeof window !== "undefined") {
            const saved = localStorage.getItem("calendar-active-index");
            return saved ? Number(saved) || 0 : 0;
        }
        return 0;
    });

    useEffect(() => {
        localStorage.setItem("calendar-active-index", String(activeIdx));
    }, [activeIdx]);

    const activeCalendar = safeCalendars[activeIdx] || {};
    const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    const { year, monthIndex } = useMemo(() => {
        const now = new Date();

        const MONTH_NAME_MAP = {
            jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
            jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
        };

        const rawMonth = String(activeCalendar.month || "").trim();
        const match = rawMonth.match(/([a-zA-Z]+)\s+(\d{4})/);

        let parsedMonthIndex = now.getMonth();
        let parsedYear = now.getFullYear();

        if (match) {
            const monthName = match[1].toLowerCase().slice(0, 3);
            parsedMonthIndex = MONTH_NAME_MAP[monthName] ?? parsedMonthIndex;
            parsedYear = parseInt(match[2], 10);
        }

        return {
            year: parsedYear,
            monthIndex: parsedMonthIndex,
        };
    }, [activeCalendar.month]);


    if (!safeCalendars.length) {
        return <NoContentFound />;
    }

    let monthStart = new Date(year, monthIndex, 1);
    let daysInMonth = [];
    try {
        const monthEnd = endOfMonth(monthStart);
        daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    } catch {
        const totalDays = Number(activeCalendar.totalDays) || 31;
        daysInMonth = Array.from({ length: totalDays }, (_, i) => new Date(year, monthIndex, i + 1));
    }

    const firstDay = getDay(monthStart);
    const blanksCount = (firstDay + 6) % 7;
    const blanks = Array.from({ length: blanksCount }, (_, i) => i);
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIndex;

    if(calendars.every(calendar => calendar.days.length === 0)) {
        return (
            <div className="flex flex-col items-center justify-center h-full">
                <h1 className="mb-5 flex flex-wrap items-center gap-3 px-3 md:px-0 text-2xl text-ink-1">
                    Academic Calendar ({CALENDAR_TYPES[calendarType || "ALL"]}) <button onClick={() => handleCalendarFetch(calendarType || "ALL")} className="h-8 px-3 rounded-lg bg-surface-1 text-ink-2 hover:text-ink-1 transition-colors">
                        <span className="text-sm font-semibold">Refresh</span>
                    </button>
                </h1>
                Calendar Not Found for the selected type.
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4">
            <h1 className="mb-5 flex flex-wrap items-center gap-3 px-3 md:px-0 text-2xl text-ink-1">
                Academic Calendar ({CALENDAR_TYPES[calendarType || "ALL"]}) <button onClick={() => handleCalendarFetch(calendarType || "ALL")} className="h-8 px-3 rounded-lg bg-surface-1 text-ink-2 hover:text-ink-1 transition-colors">
                    <span className="text-sm font-semibold">Refresh</span>
                </button>
            </h1>
            <div data-scrollable className="no-scrollbar mb-4 overflow-x-auto px-3 md:px-0">
                <SegmentedTabs
                    size="sm"
                    className="w-max"
                    value={String(activeIdx)}
                    onChange={(v) => setActiveIdx(Number(v))}
                    options={safeCalendars.map((c, idx) => ({
                        value: String(idx),
                        label: <span className="capitalize">{`${(c.month ?? "Month").toLowerCase()} ${c.year ?? ""}`}</span>,
                    }))}
                />
            </div>

            <div data-scrollable key={activeIdx} className="w-full">
                <div className="card-soft mx-3 md:mx-0 overflow-x-auto">
                    <div className="w-full min-w-[950px] grid grid-cols-7 text-center border-collapse">
                        {weekdays.map((day) => (
                            <div
                                key={day}
                                className="py-3 text-xs font-semibold text-ink-3 border-b border-line"
                            >
                                {day}
                            </div>
                        ))}

                        {blanks.map((_, i) => (
                            <div key={`blank-${i}`} className="h-36" />
                        ))}

                        {daysInMonth.map((dateObj) => {
                            const date = dateObj.getDate();
                            const dayInfo = Array.isArray(activeCalendar.days)
                                ? activeCalendar.days.find((d) => Number(d.date) === date)
                                : undefined;
                            const events = dayInfo?.events || [];

                            const hasHoliday = events.some(isHolidayEvent);
                            const hasInstructional = events.some(isInstructionalEvent);
                            const isEmpty = events.length === 0;
                            const isToday = isCurrentMonth && dateObj.getDate() === today.getDate();


                            const semiHolidayEvents = ["CAT - I", "CAT - II", "TechnoVIT", "Vibrance"];
                            const hasSemiHoliday = events.some(e =>
                                semiHolidayEvents.some(keyword =>
                                    (e.text || "").toLowerCase().includes(keyword.toLowerCase()) ||
                                    (e.category || "").toLowerCase().includes(keyword.toLowerCase())
                                )
                            );

                            let dayType = "other";
                            if (hasSemiHoliday) dayType = "semiholiday";
                            else if (hasHoliday || isEmpty || (!hasInstructional && events.length > 0)) dayType = "holiday";
                            else if (hasInstructional) dayType = "instructional";

                            const bgClass =
                                dayType === "holiday"
                                    ? "bg-rose/30"
                                    : dayType === "instructional"
                                        ? "bg-transparent"
                                        : dayType === "semiholiday"
                                            ? "bg-butter/30"
                                            : "bg-transparent";

                            return (
                                <div
                                    key={date}
                                    className={`relative flex flex-col items-start justify-start p-3 h-42 border-b border-r border-line
                                        ${bgClass}
                                        ${isToday ? "ring-2 ring-inset ring-blue-500" : ""}
                                `}
                                >
                                    <div className="w-full flex items-center justify-between">
                                        <div className="text-lg font-bold text-left text-ink-1 tabular-nums">
                                            {date}
                                        </div>
                                        <div
                                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${dayType === "holiday"
                                                ? "bg-rose text-rose-ink"
                                                : dayType === "instructional"
                                                    ? "bg-mint text-mint-ink"
                                                    : dayType === "semiholiday"
                                                        ? "bg-butter text-butter-ink"
                                                        : "bg-surface-2 text-ink-2"
                                                }`}
                                        >
                                            {dayType === "holiday"
                                                ? "Holiday"
                                                : dayType === "instructional"
                                                    ? "Working"
                                                    : dayType === "semiholiday"
                                                        ? "On campus"
                                                        : "Other"}
                                        </div>
                                    </div>

                                    <div className="mt-2 w-full text-left overflow-y-auto max-h-32">
                                        {events.length > 0 && (
                                            <ul className="mt-2 space-y-1 text-xs text-gray-600 dark:text-gray-300 midnight:text-gray-200">
                                                {events.slice(1).flatMap((e, i) => {
                                                    const tagClass = isHolidayEvent(e)
                                                        ? "bg-rose text-rose-ink"
                                                        : isInstructionalEvent(e)
                                                            ? "bg-surface-2 text-ink-2"
                                                            : "bg-butter text-butter-ink";
                                                    const label = e.category && e.category !== "General" ? e.category : e.text;
                                                    const parts = String(label).split("/").map(p => p.trim()).filter(Boolean);
                                                    return parts.map((p, j) => (
                                                        <li
                                                            key={`${i}-${j}`}
                                                            className={`inline-block px-2 py-1 rounded-md font-medium ${tagClass} mr-1 mb-1`}
                                                            title={e.text}
                                                        >
                                                            {p.replace(/^\(|\)$/g, "")}
                                                        </li>
                                                    ));
                                                })}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
