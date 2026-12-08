"use client";

import { motion } from "framer-motion";
import AnimatedNumber from "../motion/AnimatedNumber";

const EASE = [0.22, 1, 0.36, 1] as const;

const TINTS = {
  lilac: "bg-lilac text-lilac-ink",
  sky: "bg-sky text-sky-ink",
  peach: "bg-peach text-peach-ink",
  mint: "bg-mint text-mint-ink",
  butter: "bg-butter text-butter-ink",
  rose: "bg-rose text-rose-ink",
} as const;

function Stat({
  label,
  meta,
  onClick,
  trailing,
  tint = "lilac",
  index = 0,
  children,
}: {
  tint?: keyof typeof TINTS;
  index?: number;
  label: string;
  meta?: React.ReactNode;
  onClick?: () => void;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 26, delay: index * 0.06 }}
      whileHover={onClick ? { y: -3 } : undefined}
      whileTap={onClick ? { scale: 0.97 } : undefined}
      className={`snap-start shrink-0 w-[calc(50%-6px)] md:w-auto md:flex-1 text-left rounded-2xl p-4 md:p-5 ${TINTS[tint]} ${onClick ? "cursor-pointer" : "cursor-default"}`}
    >
      <div className="flex h-5 items-center justify-between text-[13px] font-semibold opacity-80">
        <span>{label}</span>
        {trailing ?? (onClick && <span aria-hidden className="text-lg leading-none">&rsaquo;</span>)}
      </div>
      <div className="mt-3 text-[30px] leading-8 font-extrabold tracking-[-0.02em] tabular-nums">{children}</div>
      <div className="mt-2 h-4 text-xs font-medium opacity-75 tabular-nums">{meta}</div>
    </motion.button>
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
}: Record<string, any>) {
  const totalODHours =
    ODhoursData && ODhoursData.length > 0 && ODhoursData[0].courses
      ? ODhoursData.reduce((sum, day) => sum + day.total, 0)
      : 0;

  const attNum = parseFloat(String(attendancePercentage?.percentage ?? 0)) || 0;
  const classes = attendancePercentage?.str ? String(attendancePercentage.str).replace("/", " of ") + " classes" : "";
  const credits = Number(marksData?.cgpa?.creditsEarned) + Number(marksData?.cgpa?.nonGradedRequirement || 0);
  const given = (s) => !!(s?.Curriculum && s?.Course);

  return (
    <motion.div
      data-scrollable
      className="no-scrollbar flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto px-3 pt-6 pb-2 md:px-0 md:scroll-px-0"
    >
      <Stat label="Attendance" meta={classes} tint={attNum >= 85 || !attNum ? "mint" : attNum >= 75 ? "butter" : "rose"} index={0}>
        <AnimatedNumber value={attNum} decimals={1} suffix="%" />
      </Stat>

      <Stat label="OD hours" meta="Used of 40 this semester" onClick={() => setODhoursIsOpen(true)} tint="lilac" index={1}>
        <AnimatedNumber value={totalODHours} />
      </Stat>

      {feedbackStatus && (
        <Stat label="Feedback" meta="Mid-semester · end-semester" tint="sky" index={2}>
          <span className="text-[17px] leading-8">
            <span>
              {given(feedbackStatus?.MidSem) ? "Given" : "Pending"}
            </span>
            <span className="mx-2 opacity-50">·</span>
            <span>
              {given(feedbackStatus?.EndSem) ? "Given" : "Pending"}
            </span>
          </span>
        </Stat>
      )}

      {marksData?.cgpa && (
        <Stat
          label="CGPA"
          meta={CGPAHidden ? "Hidden" : "Out of 10"}
          onClick={() => setCGPAHidden(!CGPAHidden)}
          trailing={<span className="text-xs font-semibold underline underline-offset-2">{CGPAHidden ? "Show" : "Hide"}</span>}
          tint="peach"
          index={3}
        >
          {CGPAHidden ? <span className="opacity-50">•••</span> : <AnimatedNumber value={marksData?.cgpa?.cgpa} />}
        </Stat>
      )}

      <Stat label="Credits earned" meta="See grade history" onClick={() => setGradesDisplayIsOpen(true)} tint="sky" index={4}>
        <AnimatedNumber value={Number.isFinite(credits) ? credits : 0} />
      </Stat>
    </motion.div>
  );
}
