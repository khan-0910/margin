"use client"

import AttendanceRing, { statusTone } from "../../motion/AttendanceRing"
import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { parseDate } from "@/lib/home"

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
                    <p className={`shrink-0 text-xl font-extrabold tabular-nums ${total ? statusTone(pct).text : "text-ink-3"}`}>{!total ? "New" : `${!decimalValues ? a.attendancePercentage : pct.toFixed(1)}%`}</p>
                ) : (
                    <AttendanceRing
                        percent={Number(a.attendancePercentage) || 0}
                        label={!decimalValues ? a.attendancePercentage : pct.toFixed(1)}
                        size={64}
                        stroke={6}
                    />
                )}
            </div>
            {bar && <HistoryBar a={a} pct={pct} />}

            <div className={`${bar ? "mt-3" : "mt-5"} flex flex-wrap items-center justify-between gap-2`}>
                {advice && <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${advice.cls}`}>{advice.text}</span>}
                <span className="text-[13px] font-medium tabular-nums text-ink-3">{attended}/{total} · {a.slotName}</span>
            </div>
        </motion.button>
    );
}

const TICK = { present: "bg-mint-mid", absent: "bg-rose-mid", od: "bg-sky-mid" }

/** One tick per class VTOP logged, oldest first, so the bar shows when you missed, not just how much */
function HistoryBar({ a, pct }) {
    const log = (Array.isArray(a.viewLink) ? a.viewLink : [])
        .map((v) => {
            const s = String(v?.status || "")
            return { date: parseDate(v?.date), kind: /absent/i.test(s) ? "absent" : /duty|\bod\b/i.test(s) ? "od" : "present" }
        })
        .filter((v) => v.date)
        .sort((x, y) => +x.date - +y.date)
    // VTOP may log only recent classes: older ones fill in front, dimmed, so the bar still matches the totals
    // VTOP counts a lab session as 2 classes but logs it once, so labs tick per session
    const per = String(a.slotName || "").startsWith("L") ? 2 : 1
    const total = Math.round((Number(a.totalClasses) || 0) / per)
    const missing = Math.max(0, total - log.length)
    const wentMissing = Math.min(missing, Math.max(0, Math.round((Number(a.attendedClasses) || 0) / per) - log.filter((l) => l.kind !== "absent").length))
    const ticks = [
        ...Array.from({ length: missing }, (_, k) => ({ date: null, kind: k < wentMissing ? "present" : "absent", old: true })),
        ...log,
    ]

    // no log yet: plain fill bar
    if (!ticks.length) return (
        <div className="relative mt-3 h-2 rounded-full bg-surface-2">
            <motion.div className={`h-full rounded-full ${statusTone(pct).fill}`} initial={{ width: 0 }} animate={{ width: `${Math.min(pct, 100)}%` }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
        </div>
    )

    const step = Math.min(0.03, 0.6 / ticks.length)
    return (
        <div className={`relative mt-3 flex h-3 items-end overflow-hidden ${ticks.length > 40 ? "gap-px" : "gap-[2px]"}`} aria-label={`${a.attendedClasses} of ${a.totalClasses} classes attended`}>
            {ticks.map((l, k) => (
                <motion.span
                    key={k}
                    title={`${l.date ? l.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "Earlier"} · ${l.kind === "od" ? "On duty" : l.kind === "absent" ? "Absent" : "Present"}`}
                    className={`h-full min-w-0 flex-1 origin-bottom rounded-[2px] ${TICK[l.kind]} ${l.old ? "opacity-45" : ""}`}
                    initial={{ scaleY: 0, opacity: 0 }}
                    animate={{ scaleY: 1, opacity: 1 }}
                    transition={{ delay: 0.1 + k * step, type: "spring", stiffness: 500, damping: 22 }}
                />
            ))}
            {/* one light sweep once the ticks land */}
            <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                initial={{ left: "-15%" }}
                animate={{ left: "110%" }}
                transition={{ delay: 0.2 + ticks.length * step, duration: 0.9, ease: "easeInOut" }}
            />
        </div>
    )
}
