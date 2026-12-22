"use client";

import { cx } from "./ui";
import { CountUp } from "./CountUp";
import { money } from "@/lib/format";
import { verdict, type Estimate } from "@/lib/estimate";

const PARTS = [
  ["travel", "Journey", "bg-lagoon"],
  ["stay", "Stays", "bg-marigold"],
  ["spend", "Food and sights", "bg-rani"],
] as const;

/** Where the money goes: one bar, three parts. */
export function CostBar({ estimate, currency, night }: { estimate: Estimate; currency: string; night?: boolean }) {
  const total = PARTS.reduce((n, [k]) => n + estimate.parts[k], 0) || 1;
  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden="true" className={cx("flex h-2.5 gap-0.5 overflow-hidden rounded-full", night ? "bg-white/15" : "bg-paper-deep")}>
        {PARTS.map(([k, , colour]) => (
          <span key={k} className={cx("transition-[width] duration-500 ease-[var(--ease-out-expo)]", colour)} style={{ width: `${(estimate.parts[k] / total) * 100}%` }} />
        ))}
      </div>
      <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {PARTS.map(([k, label, colour]) => (
          <div key={k} className="flex items-center gap-1.5">
            <dt className="flex items-center gap-1.5">
              <span aria-hidden="true" className={cx("size-2.5 rounded-full", colour)} />
              {label}
            </dt>
            <dd className="font-semibold tabular">{money(estimate.parts[k], currency)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The budget as typed against the usual cost: a marker on the range, and what to do if it's short. */
export function BudgetCheck({ perPerson, people, estimate, currency, style, cheaper, onUse }: {
  perPerson: number;
  people: number;
  estimate: Estimate;
  currency: string;
  style: string;
  /** A cheaper style this budget would cover, if there is one. */
  cheaper?: { label: string; pick: () => void };
  onUse: (total: number) => void;
}) {
  const v = perPerson > 0 ? verdict(perPerson, estimate) : null;
  const max = Math.max(estimate.high * 1.5, perPerson * 1.1);
  const pct = (n: number) => `${Math.min(100, (n / max) * 100)}%`;
  const usual = Math.round(estimate.mid * people);
  return (
    <div className={cx("flex flex-col gap-3 rounded-[var(--radius-card)] p-4 transition-colors duration-300", v === "short" ? "bg-crimson-soft" : v ? "bg-leaf-soft" : "bg-paper-deep")}>
      <div aria-hidden="true" className="relative mt-1 h-2.5 rounded-full bg-ink/12">
        <span className="absolute inset-y-0 rounded-full bg-ink transition-[left,right] duration-500 ease-[var(--ease-out-expo)]" style={{ left: pct(estimate.low), right: `calc(100% - ${pct(estimate.high)})` }} />
        {v && <span className={cx("absolute top-1/2 size-5 -translate-1/2 rounded-full border-3 border-white shadow-lift transition-[left] duration-500 ease-[var(--ease-out-expo)]", v === "short" ? "bg-crimson" : "bg-leaf")} style={{ left: pct(perPerson) }} />}
      </div>
      <p role="status" className="leading-snug">
        {v === "short" ? (
          <>
            <strong>Likely {money(estimate.low - perPerson, currency)} or more short per person.</strong> {style} trips like this usually cost {money(estimate.low, currency)} to{" "}
            {money(estimate.high, currency)} each.
          </>
        ) : v ? (
          <>
            <strong>{v === "roomy" ? "More than enough." : "That should cover it."}</strong> You&apos;ve set {money(perPerson, currency)} each; {style.toLowerCase()} trips like this usually cost{" "}
            {money(estimate.low, currency)} to {money(estimate.high, currency)}.
          </>
        ) : (
          <>
            {style} trips like this usually cost {money(estimate.low, currency)} to {money(estimate.high, currency)} each.
          </>
        )}
      </p>
      {(v === null || v === "short") && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onUse(usual)} className="min-h-10 cursor-pointer rounded-full bg-ink px-4 text-sm font-bold text-white transition-transform duration-150 active:scale-[0.97]">
            Use {money(usual, currency)} for the group
          </button>
          {cheaper && (
            <button type="button" onClick={cheaper.pick} className="min-h-10 cursor-pointer rounded-full border border-ink/50 bg-card px-4 text-sm font-bold transition-transform duration-150 active:scale-[0.97]">
              Switch to {cheaper.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** The running total over the planner's map. */
export function CostTicket({ estimate, currency, title, facts, people }: { estimate: Estimate | null; currency: string; title: string; facts: string; people: number }) {
  return (
    <div className="on-night flex flex-col gap-4 rounded-[var(--radius-card)] bg-night p-5 text-white shadow-lift">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="truncate font-display text-xl">{title}</p>
          <p className="text-white/80">{facts}</p>
        </div>
        {estimate && (
          <p className="text-right leading-tight">
            <CountUp value={estimate.mid} currency={currency} className="font-display text-3xl text-marigold" />
            <span className="block text-sm text-white/80">
              each, about {money(estimate.mid * people, currency)} in all
            </span>
          </p>
        )}
      </div>
      {estimate ? <CostBar estimate={estimate} currency={currency} night /> : <p className="text-sm text-white/80">Add both ends of the trip and your dates to see what it usually costs.</p>}
    </div>
  );
}
