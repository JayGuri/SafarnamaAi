"use client";

import { useEffect, useRef } from "react";
import { money } from "@/lib/format";

/** An amount that rolls to its new value, so a change of style, days or people is seen as well as read. */
export function CountUp({ value, currency, className }: { value: number; currency: string; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  useEffect(() => {
    const from = shown.current;
    if (from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = value;
      if (el.current) el.current.textContent = money(value, currency);
      return;
    }
    const t0 = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - t0) / 500);
      shown.current = from + (value - from) * (1 - (1 - t) ** 3);
      if (el.current) el.current.textContent = money(shown.current, currency);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, currency]);
  // Screen readers get the final amount once, not every frame.
  return (
    <span className={className}>
      <span className="sr-only">{money(value, currency)}</span>
      <span ref={el} aria-hidden="true" className="tabular">
        {money(value, currency)}
      </span>
    </span>
  );
}
