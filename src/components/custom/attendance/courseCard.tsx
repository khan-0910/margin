"use client"

import AttendanceRing, { statusTone } from "../../motion/AttendanceRing"
import { useState, useEffect } from "react"
import { motion } from "framer-motion"

const titleCase = (t?: string) => (t || "").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

export default function CourseCard({ a, onClick, activeDay, isHoliday, decimalValues, runsToday = undefined, bar = false }) {
    const [ongoing, setOngoing] = useState(false);
    const lab = a.slotName.split('')[0] === "L";

    const isOngoing = () => {
        if (!a.time || !activeDay) return false;

        // runsToday: the timetable today follows (a Saturday can run Friday's)
        const today = runsToday || new Date().toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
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
        const t = setInterval(() => setOngoing(isOngoing()), 30_000);
        return () => clearInterval(t);
    }, [a.time, activeDay, runsToday]);

    const total = a.totalClasses || 0;
    const attended = a.attendedClasses || 0;
    const pct = total ? (attended / total) * 100 : 0;
    const live = ongoing && !isHoliday;

    let advice: { text: string; cls: string } | null = null;
    if (total > 0) {
        const unit = (n: number) => `${n} ${lab ? (n === 1 ? "lab" : "labs") : (n === 1 ? "class" : "classes")}`;
        if (pct < 75) {
            const needed = Math.ceil((0.75 * total - attended) / 0.25);
            advice = { text: `Attend ${unit(lab ? Math.ceil(needed / 2) : needed)} more to reach 75%`, cls: "bg-rose text-rose-ink" };
        } else {
            const canMiss = Math.floor(attended / 0.75 - total);
            const v = lab ? Math.floor(canMiss / 2) : canMiss;
            advice = v === 0
                ? { text: pct >= 85 ? `No skips yet, too few classes held` : `On the line, attend the next ${lab ? "lab" : "class"}`, cls: pct >= 85 ? "bg-sky text-sky-ink" : "bg-butter text-butter-ink" }
                : { text: `Can skip ${unit(v)} and stay above 75%`, cls: "bg-mint text-mint-ink" };
        }
    }

    return (
        <motion.button
            type="button"
            onClick={onClick}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={`card-soft group h-full w-full text-left ${bar ? "p-4" : "p-5"} cursor-pointer outline-none transition-shadow duration-200 hover:shadow-[0_2px_4px_rgb(0_0_0/0.05),0_18px_36px_-12px_rgb(0_0_0/0.22)] focus-visible:ring-2 focus-visible:ring-blue-300
                ${live ? "neon-live" : ""}`}
        >
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    {live && (
                        <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-blue-500 px-2.5 py-1 text-xs font-bold text-on-accent">
                            <span className="relative flex h-1.5 w-1.5"><span className="absolute inset-0 animate-ping rounded-full bg-black/30" /><span className="h-1.5 w-1.5 rounded-full bg-on-accent" /></span>
                            In class now
                        </p>
                    )}
                    {a.time && <p className="text-sm font-semibold tabular-nums text-blue-700 dark:text-blue-400">{a.time}</p>}
                    <h3 className={`${a.time ? "mt-1" : ""} ${bar ? "text-[15px]" : "text-[17px]"} font-bold leading-6 tracking-[-0.01em] text-ink-1`}>{a.courseTitle}{lab && !/lab/i.test(a.courseTitle) && <span className="ml-1.5 text-xs font-semibold text-ink-3">Lab</span>}</h3>
                    <p className="mt-1 text-[13px] text-ink-3">
                        {[a.slotVenue, titleCase(a.faculty)].filter(Boolean).join("  ·  ")}
                    </p>
                </div>
                {bar ? (
                    <p className={`shrink-0 text-xl font-extrabold tabular-nums ${statusTone(pct).text}`}>{!decimalValues ? a.attendancePercentage : pct.toFixed(1)}%</p>
                ) : (
                    <AttendanceRing
                        percent={Number(a.attendancePercentage) || 0}
                        label={!decimalValues ? a.attendancePercentage : pct.toFixed(1)}
                        size={64}
                        stroke={6}
                    />
                )}
            </div>
            {bar && (
                <div className="relative mt-3 h-2 rounded-full bg-surface-2">
                    <motion.div
                        className={`h-full rounded-full ${statusTone(pct).fill}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(pct, 100)}%` }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
                    />
                    {/* 75% line */}
                    <span className="absolute -inset-y-1 left-3/4 w-px bg-ink-3/60" />
                </div>
            )}

            <div className={`${bar ? "mt-3" : "mt-5"} flex flex-wrap items-center justify-between gap-2`}>
                {advice && <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${advice.cls}`}>{advice.text}</span>}
                <span className="text-[13px] font-medium tabular-nums text-ink-3">{attended}/{total} · {a.slotName}</span>
            </div>
        </motion.button>
    );
}
