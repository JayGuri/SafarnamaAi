"use client";

import { useState } from "react";
import type { BudgetTier } from "@/lib/api";
import { DESTINATIONS } from "@/lib/destinations";
import { estimateTrip } from "@/lib/estimate";
import { money, plural } from "@/lib/format";
import { findCity } from "@/lib/places";
import { CountUp } from "./CountUp";
import { ButtonLink, cx } from "./ui";

const FROM = ["Mumbai", "Delhi", "Bengaluru", "Kolkata"];
const TO = ["Goa", "Jaipur", "Leh", "Bali", "Kyoto", "Lisbon"].filter((n) => DESTINATIONS.some((d) => d.name === n));
const STYLES: [BudgetTier, string, string][] = [
  ["budget", "Budget", "Hostels, street food, trains and buses"],
  ["comfort", "Comfort", "Mid-range hotels, a few taxis"],
  ["luxury", "Luxury", "Top hotels, private transfers"],
];

/** What a trip usually costs, before anyone fills in a form. */
export function HomeCost() {
  const [from, setFrom] = useState(FROM[0]);
  const [to, setTo] = useState(TO[0]);
  const [people, setPeople] = useState(2);
  const [days, setDays] = useState(5);
  const a = findCity(from)!;
  const b = findCity(to)!;
  const prices = STYLES.map(([tier]) => estimateTrip({ from: a, to: b, days, people, tier, currency: "INR" })!);
  const top = prices[2].mid;
  return (
    <section aria-labelledby="cost" className="on-night bg-rani text-white">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-20">
        <div className="flex flex-col gap-7">
          <h2 id="cost" className="text-4xl sm:text-6xl">
            Know the cost before you plan
          </h2>
          <Chips label="Leaving from" name="cost-from" options={FROM} value={from} onChange={setFrom} />
          <Chips label="Going to" name="cost-to" options={TO} value={to} onChange={setTo} />
          <div className="grid gap-6 sm:grid-cols-2">
            <Slider label="People" value={people} text={plural(people, "person", "people")} min={1} max={10} onChange={setPeople} />
            <Slider label="Days" value={days} text={plural(days, "day")} min={2} max={14} onChange={setDays} />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {STYLES.map(([tier, name, body], i) => (
            <div key={tier} className="relative isolate overflow-hidden rounded-[var(--radius-card)] bg-rani-deep p-5 sm:p-6">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 -z-10 w-full origin-left bg-night transition-transform duration-700 ease-[var(--ease-out-expo)]"
                style={{ transform: `scaleX(${Math.max(0.04, prices[i].mid / top)})` }}
              />
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
                <div>
                  <h3 className="text-2xl">{name}</h3>
                  <p className="text-white/90">{body}</p>
                </div>
                <p className="leading-tight sm:text-right">
                  <CountUp value={prices[i].mid} currency="INR" className="font-display text-4xl text-marigold" />
                  <span className="block text-sm text-white/90">each, {money(prices[i].mid * people, "INR")} in all</span>
                </p>
              </div>
            </div>
          ))}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-sm text-sm text-white/90">Typical prices for the journey, stays, food and sights. A guide, not a quote.</p>
            <ButtonLink size="lg" href={`/plan?from=${encodeURIComponent(`${a.name}, ${a.country}`)}&to=${encodeURIComponent(`${b.name}, ${b.country}`)}`}>
              Plan {to}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

function Chips({ label, name, options, value, onChange }: { label: string; name: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o}
            className={cx(
              "flex min-h-11 cursor-pointer items-center rounded-full border-2 px-4 font-bold transition-[background-color,color,transform] duration-200 active:scale-95",
              "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-marigold",
              value === o ? "border-white bg-white text-rani-deep" : "border-white/60 hover:border-white",
            )}
          >
            <input type="radio" className="sr-only" name={name} checked={value === o} onChange={() => onChange(o)} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Slider({ label, value, text, min, max, onChange }: { label: string; value: number; text: string; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="flex items-baseline justify-between">
        <span className="font-semibold">{label}</span>
        <span className="font-display text-2xl tabular">{value}</span>
      </span>
      <input type="range" className="slider" min={min} max={max} value={value} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} />
    </label>
  );
}
