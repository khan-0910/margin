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
  const surface = !mounted ? undefined : light ? "#ffffff" : resolvedTheme === "midnight" ? "#0a0a0a" : "#1e293b";

  return (
    <SpotlightCard
      key={light ? "l" : "d"}
      theme={light ? "light" : "dark"}
      spotlightColor={color ?? (light ? "rgba(37,99,235,0.35)" : "rgba(96,165,250,0.55)")}
      intensity={light ? 0.12 : 0.18}
      spotlightSize={260}
      borderGlow={0.8}
      className={className}
      style={surface ? ({ "--spotlight-card-surface": surface } as React.CSSProperties) : undefined}
      {...rest}
    >
      {children}
    </SpotlightCard>
  );
}
