"use client";

import { useRef } from "react";
import { cx } from "./ui";

type Tab<T extends string> = { id: T; label: string };

/** WAI-ARIA tabs: arrow keys / Home / End move between tabs, only the active tab is in the tab order. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  idPrefix,
  panelPrefix = idPrefix,
  label,
  className,
}: {
  tabs: Tab<T>[];
  value: T;
  onChange: (id: T) => void;
  idPrefix: string;
  /** When two tab lists (phone and desktop) control the same panels. */
  panelPrefix?: string;
  label: string;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (i: number) => {
    const n = (i + tabs.length) % tabs.length;
    onChange(tabs[n].id);
    refs.current[n]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={cx("relative isolate flex rounded-full border border-rule bg-paper-deep p-1", className)}>
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 -z-10 rounded-full bg-ink transition-transform duration-300 ease-[var(--ease-out-expo)]"
        style={{ width: `calc((100% - 0.5rem) / ${tabs.length})`, transform: `translateX(${tabs.findIndex((t) => t.id === value) * 100}%)` }}
      />
      {tabs.map((t, i) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${t.id}`}
            aria-selected={selected}
            aria-controls={`${panelPrefix}-panel-${t.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") move(i + 1);
              else if (e.key === "ArrowLeft") move(i - 1);
              else if (e.key === "Home") move(0);
              else if (e.key === "End") move(tabs.length - 1);
              else return;
              e.preventDefault();
            }}
            className={cx(
              "h-10 min-w-0 flex-1 basis-0 cursor-pointer rounded-full px-2 text-sm font-semibold transition-colors duration-150",
              selected ? "text-paper" : "text-ink-soft hover:text-ink",
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export const panelProps = (idPrefix: string, id: string) => ({
  role: "tabpanel" as const,
  id: `${idPrefix}-panel-${id}`,
  "aria-labelledby": `${idPrefix}-tab-${id}`,
});
