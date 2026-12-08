"use client";
import { Eye, EyeOff, Lock, User, Sparkles, CalendarCheck2, GraduationCap, Utensils, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { motion, AnimatePresence } from "framer-motion";
import SplitText from "@/components/reactbits/SplitText";
import ShinyText from "@/components/reactbits/ShinyText";
import ClickSpark from "@/components/reactbits/ClickSpark";

const DarkVeil = dynamic(() => import("@/components/reactbits/DarkVeil"), { ssr: false });

gsap.registerPlugin(useGSAP);

const FEATURES = [
  { icon: CalendarCheck2, label: "Attendance" },
  { icon: GraduationCap, label: "Marks & CGPA" },
  { icon: Sparkles, label: "Timetable" },
  { icon: Utensils, label: "Mess menu" },
];

export default function LoginForm({
  username,
  setUsername,
  password,
  setPassword,
  message,
  handleFormSubmit,
  progressBar,
  handleDemoClick
}) {
  const isLoading = message.startsWith("Logging");
  const isError = /invalid|fail|error|expired/i.test(message);
  const [showPassword, setShowPassword] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLFormElement>(null);

  // Entrance choreography
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.fromTo(".lg-mark", { scale: 0.4, rotate: -90, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1.2 })
          .fromTo(card.current, { y: 60, opacity: 0, scale: 0.94, rotateX: 12, transformPerspective: 900 }, { y: 0, opacity: 1, scale: 1, rotateX: 0, duration: 1.1, clearProps: "transform" }, 0.35)
          .fromTo(".lg-field", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08 }, 0.6)
          .fromTo(".lg-chip", { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.06 }, 0.8)
          .fromTo(".lg-foot", { opacity: 0 }, { opacity: 1, duration: 0.8 }, 1.0);
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  // Shake the card on a failed login
  useEffect(() => {
    if (!isError || !card.current) return;
    gsap.fromTo(card.current, { x: 0 }, { x: 0, duration: 0.5, ease: "power2.out",
      keyframes: { x: [0, -12, 10, -7, 5, -2, 0] } });
  }, [isError, message]);

  const field =
    "lg-field group relative flex items-center rounded-xl border border-white/10 bg-white/[0.04] focus-within:border-blue-400/60 focus-within:bg-white/[0.07] transition-colors duration-300";
  const input =
    "w-full bg-transparent py-3.5 pl-11 pr-12 text-[15px] text-white placeholder-white/35 outline-none";

  return (
    <div ref={root} className="relative w-full min-h-[100svh] overflow-hidden text-white">
      {/* React Bits background */}
      <div className="pointer-events-none absolute inset-0">
        <DarkVeil color="#4f7dff" speed={0.55} brightness={1.6} glow={0.9} grain={0.04} mouseInteraction intro />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_30%,rgba(4,6,13,0.85)_95%)]" />
      </div>

      <div className="relative min-h-[100svh] flex flex-col items-center justify-center px-4 py-12">
        {/* Brand */}
        <div className="text-center mb-9">
          <div className="lg-mark mx-auto mb-5 h-16 w-16 rounded-2xl p-[1.5px] bg-gradient-to-br from-blue-400 via-violet-500 to-cyan-400 shadow-[0_0_40px_-5px_rgba(99,102,241,0.6)]">
            <div className="h-full w-full rounded-[14px] bg-[#070b17] flex items-center justify-center font-display text-2xl font-bold bg-clip-padding">
              <span className="bg-gradient-to-br from-white to-blue-300 bg-clip-text text-transparent">U</span>
            </div>
          </div>
          <SplitText
            text="Uni CC"
            tag="h1"
            className="font-display text-5xl md:text-6xl font-bold tracking-tight"
            splitType="chars"
            effect="rise"
            delay={60}
            duration={0.9}
            trigger="load"
            hoverEffect="lift"
            textAlign="center"
          />
          <div className="mt-3 text-[15px]">
            <ShinyText
              text="Your VTOP, beautifully simple."
              color="rgba(255,255,255,0.55)"
              shineColor="#ffffff"
              speed={3}
            />
          </div>
        </div>

        {/* Card */}
        <form
          ref={card}
          onSubmit={handleFormSubmit}
          className="relative w-full max-w-[400px] rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-2xl p-7 space-y-4 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]"
        >
          <div className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-blue-400/70 to-transparent" />

          <div className="lg-field mb-1">
            <h2 className="font-display text-xl font-semibold">Welcome back</h2>
            <p className="text-sm text-white/45">Sign in with your VTOP credentials</p>
          </div>

          <label className={field}>
            <User className="absolute left-3.5 h-[18px] w-[18px] text-white/35 group-focus-within:text-blue-300 transition-colors" />
            <input
              className={input}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Registration number"
              autoComplete="username"
              autoCapitalize="characters"
            />
          </label>

          <label className={field}>
            <Lock className="absolute left-3.5 h-[18px] w-[18px] text-white/35 group-focus-within:text-blue-300 transition-colors" />
            <input
              className={input}
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="current-password"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 rounded-lg p-2.5 text-white/40 hover:text-white hover:bg-white/5 transition"
              onClick={() => setShowPassword(!showPassword)}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={showPassword ? "off" : "on"}
                  initial={{ rotate: -60, opacity: 0, scale: 0.6 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 60, opacity: 0, scale: 0.6 }}
                  transition={{ duration: 0.18 }}
                  className="block"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </label>

          <div className="lg-field pt-1">
            <ClickSpark sparkColor={["#93c5fd", "#c4b5fd", "#ffffff"]} sparkCount={10} sparkRadius={26} disabled={isLoading}>
              <motion.button
                type="submit"
                disabled={isLoading}
                whileHover={!isLoading ? { y: -1 } : undefined}
                whileTap={!isLoading ? { scale: 0.98 } : undefined}
                className="group/btn relative w-full overflow-hidden rounded-xl py-3.5 font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-600 bg-[length:200%_100%] hover:bg-[position:100%_0] transition-[background-position] duration-700 shadow-[0_10px_30px_-10px_rgba(79,70,229,0.8)] disabled:cursor-wait"
              >
                {isLoading && (
                  <motion.span
                    className="absolute inset-y-0 left-0 bg-white/20"
                    initial={{ width: 0 }}
                    animate={{ width: `${progressBar ?? 0}%` }}
                    transition={{ type: "spring", stiffness: 80, damping: 20 }}
                  />
                )}
                <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                <span className="relative inline-flex items-center gap-2">
                  {isLoading ? `Signing in… ${Math.round(progressBar ?? 0)}%` : "Sign in"}
                  {!isLoading && <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" />}
                </span>
              </motion.button>
            </ClickSpark>
          </div>

          <AnimatePresence>
            {message && (
              <motion.p
                key={message}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className={`text-center text-sm whitespace-pre-wrap ${isError ? "text-red-400" : "text-white/60"}`}
              >
                {message}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="lg-field flex items-center gap-3 py-1 text-xs text-white/30">
            <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
          </div>

          <motion.button
            type="button"
            onClick={handleDemoClick}
            whileTap={{ scale: 0.98 }}
            className="lg-field w-full rounded-xl border border-white/10 py-3 text-sm font-medium text-white/75 hover:text-white hover:bg-white/[0.06] hover:border-white/20 transition"
          >
            Explore the demo
          </motion.button>
        </form>

        {/* Feature chips */}
        <div className="mt-7 flex flex-wrap justify-center gap-2 max-w-md">
          {FEATURES.map(({ icon: Icon, label }) => (
            <span key={label} className="lg-chip inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/55">
              <Icon className="h-3.5 w-3.5 text-blue-300/80" /> {label}
            </span>
          ))}
        </div>

        <p className="lg-foot mt-8 text-center text-[11px] leading-relaxed text-white/30 max-w-sm">
          Not affiliated with VIT or VTOP. For educational use only.<br />
          Please read the Privacy Policy &amp; Terms of Service before using the app.
        </p>
      </div>
    </div>
  );
}
