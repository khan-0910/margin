"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import SpotlightCard from "@/components/reactbits/SpotlightCard";

/**
 * React Bits SpotlightCard wired to the app's three themes
 * (light / dark / midnight), with the surface colour matched to each.
 */
export default function GlowCard({
  children,
  className = "",
  color,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { color?: string }) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const light = mounted && resolvedTheme === "light";

  return (
    <SpotlightCard
      key={light ? "l" : "d"}
      theme={light ? "light" : "dark"}
      spotlightColor={color ?? (light ? "rgba(37,99,235,0.35)" : "rgba(96,165,250,0.55)")}
      intensity={light ? 0.12 : 0.18}
      spotlightSize={260}
      borderGlow={0.8}
      className={`[--glow-surface:#ffffff] dark:[--glow-surface:#1e293b] midnight:[--glow-surface:#0a0a0a] border border-gray-200/80 dark:border-transparent midnight:border-transparent ${className}`}
      {...rest}
    >
      {children}
    </SpotlightCard>
  );
}
