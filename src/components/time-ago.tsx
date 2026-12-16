"use client";

import { useEffect, useState } from "react";
import { timeAgo } from "@/lib/format";

/**
 * Relative timestamps read the clock, which Next.js requires to happen
 * after prerendering — so compute in an effect and refresh every minute.
 */
export function TimeAgo({ iso, prefix }: { iso: string; prefix?: string }) {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setLabel(timeAgo(iso));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [iso]);

  return (
    <>
      {prefix}
      {label ?? "just now"}
    </>
  );
}
