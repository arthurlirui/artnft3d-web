"use client";

import { useEffect, useRef, useState } from "react";
import { formatCompact } from "@/lib/format";

/**
 * Animates a number from 0 → target on mount using requestAnimationFrame
 * with an ease-out curve. Used in the hero stats grid so the numbers feel
 * alive instead of static.
 */
export function AnimatedStat({
  value,
  suffix = "",
  duration = 1200,
}: {
  value: number;
  suffix?: string;
  duration?: number;
}) {
  const [display, setDisplay] = useState(0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const start = performance.now();

    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    }

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [value, duration]);

  return (
    <span>
      {formatCompact(display)}
      {suffix}
    </span>
  );
}
