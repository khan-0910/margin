"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";

/** The one line a refresh ends on: all loaded, or which sources did not */
export const doneLine = (failed: string[]) => {
  if (!failed.length) return "All data loaded";
  const list = new Intl.ListFormat("en-GB", { type: "conjunction" }).format(failed);
  return `${list[0].toUpperCase()}${list.slice(1)} didn't load, the rest is up to date`;
};

const isBad = (t: string) => /didn't|couldn't|fail|invalid|error|captcha/i.test(t);

/** Floating one-line status: never pushes the page, success fades, a problem stays until dismissed */
export default function RefreshLine({ busy, text, progress, onDone }: { busy: boolean; text: string; progress?: number; onDone: () => void }) {
  const bad = !busy && isBad(text);
  useEffect(() => {
    if (busy || !text || bad) return;
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [busy, text, bad]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {(busy || !!text) && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-50 flex justify-center px-4 md:bottom-6"
        >
          <div className="pointer-events-auto relative flex max-w-full items-center gap-2.5 overflow-hidden rounded-2xl border border-line bg-surface-1/95 py-2 pl-3.5 pr-3.5 text-[13px] shadow-[0_12px_32px_-14px_rgb(0_0_0/0.55)] backdrop-blur-md">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${busy ? "animate-pulse bg-blue-300" : bad ? "bg-rose-mid" : "bg-mint-mid"}`} />
            <span className="line-clamp-2 font-medium leading-snug text-ink-1">{busy ? "Refreshing from VTOP" : text}</span>
            {bad && (
              <button onClick={onDone} className="-my-1 -mr-1.5 shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink-1">
                Dismiss
              </button>
            )}
            {busy && (
              <motion.span className="absolute bottom-0 left-0 h-px bg-blue-300" initial={{ width: "8%" }} animate={{ width: `${Math.min(Math.max(progress || 10, 8), 100)}%` }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
