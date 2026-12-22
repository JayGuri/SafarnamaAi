// What a trip usually costs, before any plan exists: instant, free and rough on purpose. Typical prices by
// country and travel style, plus the journey by distance. The plan itself is costed stop by stop later.
import type { BudgetTier, GroupType, Pace, Place } from "./api";
import { distanceKm } from "./geo";

export type Estimate = { low: number; mid: number; high: number; parts: { travel: number; stay: number; spend: number } };
export type EstimateInput = {
  from: Place;
  to: Place;
  days: number;
  people: number;
  tier: BudgetTier;
  group?: GroupType | "";
  pace?: Pace;
  start?: string;
  currency: string;
};

// How dear a country is for visitors, 1 (India, Vietnam) to 5 (Switzerland, Iceland).
const LEVELS: [level: number, countries: string][] = [
  [1, "India|Nepal|Sri Lanka|Vietnam|Cambodia|Laos|Indonesia|Pakistan|Bangladesh|Egypt|Bolivia|Myanmar"],
  [2, "Thailand|Malaysia|Philippines|Georgia|Turkey|Türkiye|Morocco|Peru|Colombia|Uzbekistan|Azerbaijan|Kazakhstan|Armenia|Tanzania|Kenya|South Africa|China|Bhutan|Tunisia|Ecuador|Argentina|Albania|Serbia|Romania|Bulgaria|Mauritius"],
  [3, "Portugal|Spain|Greece|Poland|Czechia|Czech Republic|Hungary|Croatia|Taiwan|South Korea|Japan|Mexico|Chile|Brazil|Costa Rica|Oman|Jordan|Cuba|Fiji|Saudi Arabia|Bahrain|Estonia|Latvia|Lithuania|Slovenia|Cyprus|Malta"],
  [4, "France|United Kingdom|Germany|Netherlands|The Netherlands|Italy|Austria|Belgium|United States|Canada|Australia|New Zealand|Singapore|United Arab Emirates|Qatar|Ireland|Finland|Sweden|Hong Kong|Luxembourg|Israel|Kuwait"],
  [5, "Switzerland|Norway|Iceland|Denmark|Maldives|Seychelles|Monaco|Bermuda"],
];
const LEVEL = new Map(LEVELS.flatMap(([n, names]) => names.split("|").map((c) => [c, n] as const)));

// US dollars by level: [a room for two per night, food + getting around + tickets per person per day]
const PRICES: Record<BudgetTier, [room: number, spend: number][]> = {
  budget: [[15, 13], [24, 24], [55, 45], [90, 65], [130, 95]],
  comfort: [[45, 28], [70, 45], [120, 85], [190, 125], [280, 180]],
  luxury: [[160, 75], [230, 120], [380, 210], [550, 300], [850, 420]],
};
const LAND = [1, 1.3, 2.5, 3.5, 4.5]; // trains and buses, relative to level 1

// ponytail: fixed exchange rates (late 2026, per US dollar). A few percent out is well inside the range shown.
const RATE: Record<string, number> = { USD: 1, INR: 90, EUR: 0.86, GBP: 0.75, AED: 3.67, SGD: 1.29, THB: 32.5, JPY: 155, AUD: 1.51, CAD: 1.39 };

/** The return journey, per person, in dollars. */
function journey(km: number, abroad: boolean, tier: BudgetTier, level: number): number {
  if (km < 30) return 0;
  const byLand = !abroad && km < (tier === "budget" ? 1200 : tier === "comfort" ? 600 : 300);
  if (byLand) return Math.max(4, km * 2 * { budget: 0.018, comfort: 0.045, luxury: 0.14 }[tier] * LAND[level - 1]);
  const economy = (70 + 0.085 * km) * (abroad ? 1 : 0.7);
  return economy * { budget: 0.9, comfort: 1.1, luxury: 2.4 }[tier];
}

/** Per person, for the whole trip, in the trip's currency. Null when there isn't enough to go on. */
export function estimateTrip({ from, to, days, people, tier, group, pace, start, currency }: EstimateInput): Estimate | null {
  const rate = RATE[currency];
  if (!rate || days < 1 || people < 1) return null;
  const level = LEVEL.get(to.country ?? "") ?? 3;
  const [room, daily] = PRICES[tier][level - 1];
  const rooms = Math.ceil(people / (group === "family" ? 3 : 2));
  // A solo budget traveller takes a hostel bed, not a double room.
  const perNight = people === 1 && tier === "budget" ? room * 0.6 : (room * rooms) / people;
  const holidays = !!start && /-12-(2[0-9]|3[01])$|-01-0[1-3]$/.test(start);
  const travel = journey(distanceKm([from.lng, from.lat], [to.lng, to.lat]), from.country !== to.country, tier, level) * (holidays ? 1.2 : 1);
  const stay = perNight * (days - 1) * (holidays ? 1.3 : 1);
  const spend = daily * days * { relaxed: 0.92, balanced: 1, packed: 1.12 }[pace ?? "balanced"];
  const mid = (travel + stay + spend) * rate;
  return {
    low: tidy(mid * 0.85),
    mid: tidy(mid),
    high: tidy(mid * 1.2),
    parts: { travel: tidy(travel * rate), stay: tidy(stay * rate), spend: tidy(spend * rate) },
  };
}

/** Two significant figures or so: an estimate shouldn't look like a quote. */
function tidy(n: number): number {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(n, 1))) - 1) / 2;
  return Math.round(n / step) * step;
}

/** How a budget compares with the usual cost, both per person. */
export const verdict = (perPerson: number, e: Estimate): "short" | "fits" | "roomy" => (perPerson < e.low ? "short" : perPerson > e.high * 1.15 ? "roomy" : "fits");
