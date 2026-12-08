"use client"

import { CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, Clock, User2 } from "lucide-react"
import GlowCard from "../../motion/GlowCard"
import AttendanceRing, { attendanceColor } from "../../motion/AttendanceRing"
import { useState, useEffect } from "react"

export default function CourseCard({ a, onClick, activeDay, isHoliday, decimalValues }) {
    const [ongoing, setOngoing] = useState(false);
    const lab = a.slotName.split('')[0] === "L";

    const isOngoing = () => {
        if (!a.time || !activeDay) return false;

        const today = new Date().toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
        if (!today.startsWith(activeDay.slice(0, 3).toUpperCase())) return false;

        const [startStr, endStr] = a.time.split("-").map(t => t.trim());
        if (!startStr || !endStr) return false;

        const parseTime = (str) => {
            const [hour, minute] = str.split(":").map(Number);
            const d = new Date();
            let h = hour;
            let m = minute || 0;
            if (h < 8) h += 12;
            d.setHours(h, m, 0, 0);
            return d;
        };

        const start = parseTime(startStr);
        const end = parseTime(endStr);
        const now = new Date();

        return now >= start && now <= end;
    };

    useEffect(() => {
        setOngoing(isOngoing());
    }, [a.time, activeDay]);

    return (
        <GlowCard
            onClick={onClick}
            color={`${attendanceColor(Number(a.attendancePercentage) || 0)}55`}
            className={`relative p-4 rounded-2xl cursor-pointer h-full flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1
                ${(ongoing && !isHoliday) ? "ring-2 ring-amber-400/70 shadow-[0_0_30px_-6px_rgba(251,191,36,0.6)]" : ""}`}
        >
            {(ongoing && !isHoliday) && (
                <span className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500">
                    <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                    </span>
                    Live now
                </span>
            )}
            <div className="flex justify-between items-center">
                <div className="flex flex-col gap-2 flex-grow min-w-0">
                    <CardHeader className="p-0">
                        <CardTitle className="font-display text-base md:text-lg font-semibold leading-snug pr-16 text-gray-800 dark:text-gray-100 midnight:text-gray-100">
                            {a.courseTitle}
                        </CardTitle>
                        <p className="text-sm text-gray-500 dark:text-gray-400 midnight:text-gray-400">
                            {a.slotName}
                        </p>
                    </CardHeader>

                    <CardContent className="p-0 text-sm text-gray-600 dark:text-gray-300 midnight:text-gray-300 space-y-1">
                        <div className="flex items-center gap-2">
                            <Building2 size={16} className="text-gray-500 dark:text-gray-400 midnight:text-gray-400" />
                            <span>{a.slotVenue}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Clock size={16} className="text-gray-500 dark:text-gray-400 midnight:text-gray-400" />
                            <span>{a.time}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <User2 size={16} className="text-gray-500 dark:text-gray-400 midnight:text-gray-400 shrink-0" />
                            <span className="truncate">{a.faculty}</span>
                        </div>
                        <p>
                            <span className="text-gray-500 dark:text-gray-400">Attended</span>{" "}
                            <span className="font-semibold">
                                {a.attendedClasses}/{a.totalClasses}
                            </span>
                        </p>
                    </CardContent>
                    {a.totalClasses > 0 && (() => {
                        const attended = a.attendedClasses;
                        const total = a.totalClasses;
                        const percentage = (attended / total) * 100;

                        if (percentage < 75) {
                            const needed = Math.ceil((0.75 * total - attended) / (1 - 0.75));
                            const neededValue = lab ? Math.ceil(needed / 2) : needed;

                            return (
                                <p className="text-red-500 dark:text-red-400 midnight:text-red-400 text-sm">
                                    Need to attend <strong>{neededValue}</strong> more {lab ? "lab" : "class"}
                                    {neededValue > 1 && (lab ? "s" : "es")} to reach 75%.
                                </p>
                            );
                        } else {
                            const canMiss = Math.floor(attended / 0.75 - total);
                            const canMissValue = lab ? Math.floor(canMiss / 2) : canMiss;

                            if (canMissValue === 0) {
                                return (
                                    <p className="text-yellow-500 dark:text-yellow-400 midnight:text-yellow-400 text-sm">
                                        You are on the edge! Attend the next {lab ? "lab" : "class"}.
                                    </p>
                                );
                            } else {
                                return (
                                    <p className="text-green-500 dark:text-green-400 midnight:text-green-400 text-sm">
                                        Can miss <strong>{canMissValue}</strong> {lab ? "lab" : "class"}
                                        {canMissValue !== 1 && (lab ? "s" : "es")} and stay above 75%.
                                    </p>
                                );
                            }
                        }
                    })()}
                </div>

                <div className="flex-shrink-0 flex flex-col items-center justify-center ml-3">
                    <AttendanceRing
                        percent={Number(a.attendancePercentage) || 0}
                        label={!decimalValues ? a.attendancePercentage : (a.totalClasses ? (a.attendedClasses / a.totalClasses * 100).toFixed(1) : 0)}
                        size={96}
                    />
                    <p className="text-center text-xs font-semibold mt-2 text-gray-700 dark:text-gray-300 midnight:text-gray-300">
                        Attendance
                    </p>
                </div>
            </div>
        </GlowCard>
    );
}
