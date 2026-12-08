"use client";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

/* Signature: a week of classes ticking in, one missed, in the accent */
const STRIP = [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1];
function AttendanceStrip() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="mx-auto flex w-fit gap-1.5">
      {STRIP.map((v, i) => (
        <motion.span
          key={i}
          className={`h-5 w-2.5 rounded-[3px] ${v ? "bg-ink-1" : "bg-blue-500"}`}
          initial={reduce ? false : { scaleY: 0.2, opacity: 0 }}
          animate={{ scaleY: 1, opacity: v ? 0.9 : 1 }}
          transition={{ delay: 0.25 + i * 0.045, type: "spring", stiffness: 500, damping: 22 }}
          style={{ transformOrigin: "bottom" }}
        />
      ))}
    </div>
  );
}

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

  const input =
    "h-12 w-full rounded-xl bg-surface-2 px-4 text-[15px] font-medium text-ink-1 placeholder:text-ink-3 placeholder:font-normal outline-none ring-1 ring-transparent transition-[box-shadow,background-color] duration-200 focus:bg-surface-1 focus:ring-2 focus:ring-blue-300";

  const rise = (i: number) => ({
    initial: { opacity: 0, y: 14, filter: "blur(6px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: { duration: 0.7, delay: 0.1 + i * 0.07, ease: EASE },
  });

  return (
    <div className="relative flex min-h-[100svh] w-full flex-col items-center justify-center px-5 py-12 text-ink-1">

      <div className="relative w-full max-w-[380px]">
        <AttendanceStrip />
        <motion.div {...rise(0)} className="mt-7 text-center">
          <h1 className="text-[44px] leading-none tracking-[-0.03em]">
            Margin<span className="text-blue-500">.</span>
          </h1>
          <p className="mt-3 text-[15px] font-medium text-ink-2">Your VTOP, made readable</p>
        </motion.div>

        <motion.form
          {...rise(1)}
          onSubmit={handleFormSubmit}
          className="mt-8 rounded-2xl bg-surface-1 p-6 shadow-[0_2px_4px_rgb(0_0_0/0.04),0_24px_48px_-16px_rgb(0_0_0/0.22)]"
        >
          <label className="block">
            <span className="mb-2 block text-[13px] font-semibold text-ink-2">Registration number</span>
            <input
              className={input}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="24BCE1234"
              autoComplete="username"
              autoCapitalize="characters"
            />
          </label>

          <label className="mt-4 block">
            <span className="mb-2 block text-[13px] font-semibold text-ink-2">Password</span>
            <span className="relative block">
              <input
                className={`${input} pr-16`}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="absolute right-2 top-2 h-8 rounded-lg px-2.5 text-[13px] font-semibold text-blue-700 dark:text-blue-400 transition-colors duration-150 hover:bg-blue-500/10"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </span>
          </label>

          <motion.button
            type="submit"
            disabled={isLoading}
            whileHover={!isLoading ? { y: -1 } : undefined}
            whileTap={!isLoading ? { scale: 0.98 } : undefined}
            className="relative mt-6 h-12 w-full overflow-hidden rounded-xl bg-blue-500 text-[15px] font-bold text-on-accent shadow-[0_8px_20px_-8px_rgb(242_140_56/0.45)] transition-colors duration-150 hover:bg-blue-400 disabled:cursor-wait"
          >
            {isLoading && (
              <motion.span
                className="absolute inset-y-0 left-0 bg-black/10"
                animate={{ width: `${progressBar ?? 0}%` }}
                transition={{ duration: 0.3, ease: EASE }}
              />
            )}
            <span className="relative tabular-nums">
              {isLoading ? `Signing in  ${Math.round(progressBar ?? 0)}%` : "Sign in"}
            </span>
          </motion.button>

          {message && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-3 text-center text-[13px] font-medium whitespace-pre-wrap ${isError ? "text-rose-ink" : "text-ink-2"}`}
            >
              {message}
            </motion.p>
          )}
        </motion.form>

        <motion.div {...rise(2)} className="mt-5 text-center">
          <button
            type="button"
            onClick={handleDemoClick}
            className="text-[14px] font-semibold text-ink-2 underline decoration-ink-3/40 underline-offset-4 transition-colors hover:text-ink-1 hover:decoration-ink-1"
          >
            Look around with sample data
          </button>
        </motion.div>
      </div>

      <motion.p {...rise(3)} className="relative mt-12 max-w-[380px] text-center text-xs leading-5 text-ink-3">
        Not affiliated with VIT. Sign-in is relayed to VTOP through the UniCC server.
      </motion.p>
    </div>
  );
}
