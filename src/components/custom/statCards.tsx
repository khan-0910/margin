"use client";

import { motion, AnimatePresence } from "framer-motion";
import { CalendarCheck2, Clock4, MessageSquareText, Trophy, BookOpenCheck, Eye, EyeOff } from "lucide-react";
import GlowCard from "../motion/GlowCard";
import AnimatedNumber from "../motion/AnimatedNumber";
import { attendanceColor } from "../motion/AttendanceRing";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 24, scale: 0.95 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 260, damping: 24 } },
};

function Stat({ icon: Icon, label, hint, accent, onClick, children }: { icon: React.ElementType; label: string; hint?: string; accent: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.div
      variants={item}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      className="flex-shrink-0 snap-start w-[calc(50%-6px)] md:w-auto md:flex-1"
    >
      <GlowCard
        onClick={onClick}
        className="cursor-pointer h-full rounded-2xl p-4 md:p-5 flex flex-col justify-between gap-3 select-none"
        color={`${accent}66`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-gray-500 dark:text-gray-400 midnight:text-gray-400">{label}</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${accent}1f`, color: accent }}>
            <Icon className="h-4 w-4" />
          </span>
        </div>
        <div className="font-display text-[28px] leading-none font-bold text-gray-900 dark:text-gray-50 midnight:text-gray-50">
          {children}
        </div>
        {hint && <p className="text-[11px] text-gray-400 dark:text-gray-500">{hint}</p>}
      </GlowCard>
    </motion.div>
  );
}

export default function StatsCards({
  attendancePercentage,
  ODhoursData,
  setODhoursIsOpen,
  marksData,
  feedbackStatus,
  setGradesDisplayIsOpen,
  CGPAHidden,
  setCGPAHidden,
  attendancePercentageOrString,
  setAttendancePercentageOrString,
}) {
  const totalODHours =
    ODhoursData && ODhoursData.length > 0 && ODhoursData[0].courses
      ? ODhoursData.reduce((sum, day) => sum + day.total, 0)
      : 0;

  const attValue = attendancePercentage?.[attendancePercentageOrString] || 0;
  const attNum = parseFloat(String(attendancePercentage?.percentage ?? 0));
  const credits = Number(marksData?.cgpa?.creditsEarned) + Number(marksData?.cgpa?.nonGradedRequirement || 0);

  const fb = (s) => s?.Curriculum && s?.Course;

  return (
    <div data-scrollable className="overflow-x-auto snap-x snap-mandatory px-3 no-scrollbar">
      <motion.div variants={container} initial="hidden" animate="show" className="flex gap-3 py-4">
        <Stat
          icon={CalendarCheck2}
          label="Attendance"
          hint="Tap to switch view"
          accent={attendanceColor(attNum || 100)}
          onClick={() => setAttendancePercentageOrString(attendancePercentageOrString === "percentage" ? "str" : "percentage")}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={attendancePercentageOrString}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.2 }}
              className="block"
            >
              {attendancePercentageOrString === "percentage" && typeof attValue !== "object"
                ? <AnimatedNumber value={String(attValue).replace("%", "")} suffix="%" />
                : attValue}
            </motion.span>
          </AnimatePresence>
        </Stat>

        <Stat icon={Clock4} label="OD hours" hint="Tap for details" accent="#8b5cf6" onClick={() => setODhoursIsOpen(true)}>
          <AnimatedNumber value={totalODHours} />
          <span className="text-base font-semibold text-gray-400">/40</span>
        </Stat>

        {feedbackStatus && (
          <Stat icon={MessageSquareText} label="Feedback" accent={fb(feedbackStatus?.MidSem) && fb(feedbackStatus?.EndSem) ? "#22c55e" : "#f59e0b"} onClick={() => {}}>
            <div className="flex gap-3 text-sm font-semibold font-sans">
              {[["Mid", feedbackStatus?.MidSem], ["End", feedbackStatus?.EndSem]].map(([k, v]) => (
                <span key={k} className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${fb(v) ? "bg-emerald-500" : "bg-red-500 animate-pulse"}`} />
                  <span className={fb(v) ? "text-emerald-500" : "text-red-500"}>{k}</span>
                </span>
              ))}
            </div>
          </Stat>
        )}

        {marksData?.cgpa && (
          <Stat
            icon={CGPAHidden ? EyeOff : Trophy}
            label="CGPA"
            hint={CGPAHidden ? "Tap to reveal" : "Tap to hide"}
            accent="#f59e0b"
            onClick={() => setCGPAHidden(!CGPAHidden)}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={CGPAHidden ? "h" : "v"}
                initial={{ opacity: 0, rotateX: 90 }}
                animate={{ opacity: 1, rotateX: 0 }}
                exit={{ opacity: 0, rotateX: -90 }}
                transition={{ duration: 0.25 }}
                className="block"
              >
                {CGPAHidden ? "• • •" : <AnimatedNumber value={marksData?.cgpa?.cgpa} />}
              </motion.span>
            </AnimatePresence>
          </Stat>
        )}

        <Stat icon={BookOpenCheck} label="Credits earned" hint="Tap for grades" accent="#06b6d4" onClick={() => setGradesDisplayIsOpen(true)}>
          <AnimatedNumber value={Number.isFinite(credits) ? credits : 0} />
        </Stat>
      </motion.div>
    </div>
  );
}
