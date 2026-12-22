"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, type BudgetTier, type Meta, type Place, type TripRequest } from "@/lib/api";
import { addDays, dateRange, isoDate, money, plural, tripDays } from "@/lib/format";
import { DEFAULT_CURRENCIES, DEFAULT_INTERESTS, DEFAULT_LIMITS, emptyForm, NOTES_MAX, STEPS, stepErrors, toRequest, validatePlan, type Errors, type PlanForm } from "@/lib/validate";
import { estimateTrip, verdict } from "@/lib/estimate";
import { CityInput } from "./CityInput";
import { BudgetCheck, CostBar } from "./TripCost";
import { Alert, Button, CheckIcon, cx, FieldMessage, Input, Select, Textarea } from "./ui";

const GROUPS = [
  { value: "solo", label: "Solo", body: "Just you" },
  { value: "couple", label: "Couple", body: "Two of you" },
  { value: "family", label: "Family", body: "Kids or elders along" },
  { value: "friends", label: "Friends", body: "A group of friends" },
] as const;
const TIERS = [
  { value: "budget", label: "Budget", body: "Hostels, street food, public transport" },
  { value: "comfort", label: "Comfort", body: "Mid-range hotels, a few taxis" },
  { value: "luxury", label: "Luxury", body: "Top hotels, private transfers" },
] as const;
const PACES = [
  { value: "relaxed", label: "Relaxed", body: "Two or three things a day" },
  { value: "balanced", label: "Balanced", body: "A full day with breaks" },
  { value: "packed", label: "Packed", body: "See as much as possible" },
] as const;
/** One tap adds a common requirement; the planner treats the whole box as rules. */
const QUICK: [label: string, text: string][] = [
  ["All guys", "The group is all guys"],
  ["All girls", "The group is all girls"],
  ["Mixed group", "The group is mixed men and women"],
  ["Everyone 21+", "Everyone is 21 or older"],
  ["With kids", "We are travelling with kids"],
  ["Veg + non-veg", "Mixed veg and non-veg group: every food stop must have good options for both"],
  ["Vegetarian only", "Vegetarian food only"],
  ["No alcohol", "No alcohol or bars"],
  ["Few museums", "Not into museums, but fine with one in free time"],
  ["Nightlife first", "Nightlife and clubs are a priority"],
  ["Late starts", "Slow mornings and late nights"],
  ["Step-free", "Wheelchair-friendly, step-free places only"],
]
const LAST = STEPS.length - 1;

type Props = {
  meta?: Meta;
  submitting: boolean;
  /** The last failed submission; field errors (422) are shown on their fields. */
  serverError?: Error | null;
  /** Also receives the raw form, so the page can keep it as a draft (e.g. across signing in). */
  onSubmit: (req: TripRequest, form: PlanForm) => void;
  /** A saved draft to start from, and the step it was left on. */
  initial?: PlanForm;
  initialStep?: number;
  /** Called on every change, so the page can keep a draft and preview the route. */
  onDraft?: (form: PlanForm, step: number) => void;
  today?: string;
  /** Both ends of the trip once they're found, to price it. */
  from?: Place;
  to?: Place;
};

export function PlannerForm({ meta, submitting, serverError, onSubmit, onDraft, initial, initialStep = 0, today = isoDate(new Date()), from, to }: Props) {
  const limits = meta?.limits ?? DEFAULT_LIMITS;
  const [f, setF] = useState<PlanForm>(() => initial ?? emptyForm());
  const [step, setStep] = useState(initialStep);
  const [back, setBack] = useState(false); // steps slide the way you are going
  const [fromReview, setFromReview] = useState(false); // an "Edit" link goes back to the review, not through every step
  const [errors, setErrors] = useState<Errors>({});
  const [shownServer, setShownServer] = useState(serverError);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => onDraft?.(f, step), [f, step, onDraft]);

  // Server-side field errors (422) jump back to the first step that has one.
  if (serverError !== shownServer) {
    setShownServer(serverError);
    if (serverError instanceof ApiError) {
      const fields = Object.fromEntries(
        Object.entries(serverError.fields).map(([k, v]) => [k.split(".")[0], v]),
      ) as Errors;
      setErrors(fields);
      const s = STEPS.findIndex((st) => st.fields.some((k) => (fields as Record<string, string>)[k]));
      if (s >= 0) setStep(s);
    }
  }

  const set = <K extends keyof PlanForm>(k: K, v: PlanForm[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const goTo = (n: number) => {
    setBack(n < step);
    setStep(n);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  function next(e: FormEvent) {
    e.preventDefault();
    const all = validatePlan(f, today, limits);
    if (step < LAST) {
      const errs = stepErrors(step, all);
      setErrors(errs);
      if (Object.keys(errs).length) {
        focusFirstError(errs);
        return;
      }
      goTo(fromReview ? LAST : step + 1);
      setFromReview(false);
      return;
    }
    setErrors(all);
    const bad = STEPS.findIndex((s) => s.fields.some((k) => all[k]));
    if (bad >= 0) {
      goTo(bad);
      return;
    }
    onSubmit(toRequest(f), f);
  }

  function focusFirstError(errs: Errors) {
    const first = STEPS[step].fields.find((k) => errs[k]);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
  }

  const days = /^\d{4}-\d{2}-\d{2}$/.test(f.start_date) && f.end_date >= f.start_date ? tripDays(f.start_date, f.end_date) : 0;
  const budget = Number(f.budget.replace(/,/g, ""));
  const people = Number(f.travelers) || 0;
  const priceOf = (tier: BudgetTier) =>
    from && to ? estimateTrip({ from, to, days, people, tier, group: f.group_type, pace: f.pace, start: f.start_date, currency: f.currency }) : null;
  const price = f.budget_tier ? priceOf(f.budget_tier) : null;
  const cheaper = f.budget_tier && budget > 0 ? TIERS.slice(0, TIERS.findIndex((t) => t.value === f.budget_tier)).findLast((t) => {
    const e = priceOf(t.value);
    return e && verdict(budget / people, e) !== "short";
  }) : undefined;

  return (
    <div className="flex flex-col gap-7">
      <nav aria-label="Planner steps">
        <ol className="route">
          {STEPS.map((s, i) => (
            <li key={s.title} data-state={i < step ? "done" : i === step ? "here" : "ahead"}>
              <button type="button" onClick={() => i < step && goTo(i)} disabled={i > step} aria-current={i === step ? "step" : undefined}>
                <span aria-hidden="true" className="route-stop">
                  {i < step && <CheckIcon className="size-3" />}
                </span>
                <span className="route-name">
                  {s.title}
                  {i < step && <span className="sr-only"> (done)</span>}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <form ref={formRef} noValidate onSubmit={next} className="flex flex-col gap-6">
        <div key={step} data-back={back || undefined} className="step flex flex-col gap-6">
        <h2 ref={headingRef} tabIndex={-1} className="text-3xl outline-none sm:text-4xl">
          <span className="sr-only">
            Step {step + 1} of {STEPS.length}:{" "}
          </span>
          {STEPS[step].title}
        </h2>

        {step === 0 && (
          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="sr-only">Where and when</legend>
            <CityInput label="From" name="origin" value={f.origin} onChange={(v) => set("origin", v)} error={errors.origin} placeholder="e.g. Mumbai" />
            <CityInput label="To" name="destination" value={f.destination} onChange={(v) => set("destination", v)} error={errors.destination} placeholder="e.g. Jaipur" />
            <Input
              label="Start date"
              name="start_date"
              type="date"
              min={today}
              max={addDays(today, limits.max_days_ahead)}
              value={f.start_date}
              onChange={(e) => set("start_date", e.target.value)}
              error={errors.start_date}
            />
            <Input
              label="End date"
              name="end_date"
              type="date"
              min={f.start_date || today}
              max={f.start_date ? addDays(f.start_date, limits.max_trip_days - 1) : undefined}
              value={f.end_date}
              onChange={(e) => set("end_date", e.target.value)}
              error={errors.end_date}
              hint={days ? `${plural(days, "day")}. Up to ${limits.max_trip_days}.` : `Trips can be 1 to ${limits.max_trip_days} days.`}
            />
          </fieldset>
        )}

        {step === 1 && (
          <>
            <Choice
              legend="Who's travelling?"
              name="group_type"
              options={GROUPS}
              art={(v) => <People n={{ solo: 1, couple: 2, family: 3, friends: 4 }[v]} kids={v === "family"} />}
              value={f.group_type}
              error={errors.group_type}
              onChange={(v) => {
                set("group_type", v);
                if (v === "solo") set("travelers", "1");
                if (v === "couple") set("travelers", "2");
              }}
            />
            <div className="flex items-end gap-2">
              <Input
                label="Number of travellers"
                name="travelers"
                type="number"
                inputMode="numeric"
                min={1}
                max={limits.max_travelers}
                value={f.travelers}
                onChange={(e) => set("travelers", e.target.value)}
                error={errors.travelers}
                className="w-44"
              />
              {([-1, 1] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-label={d < 0 ? "One fewer traveller" : "One more traveller"}
                  disabled={people + d < 1 || people + d > limits.max_travelers}
                  onClick={() => set("travelers", String(people + d))}
                  className={cx("grid size-11 cursor-pointer place-items-center rounded-full border border-ink/50 bg-card text-xl font-bold transition-[transform,border-color] duration-150 hover:border-ink active:scale-90 disabled:cursor-not-allowed disabled:opacity-40", errors.travelers && "mb-7")}
                >
                  {d < 0 ? "−" : "+"}
                </button>
              ))}
            </div>
            <p className="-mt-4 text-sm text-ink-faint">Including you. Up to {limits.max_travelers}.</p>
          </>
        )}

        {step === 2 && (
          <>
            <Choice
              legend="Travel style"
              name="budget_tier"
              options={TIERS}
              value={f.budget_tier}
              error={errors.budget_tier}
              onChange={(v) => set("budget_tier", v)}
              foot={(v) => {
                const e = priceOf(v);
                return (
                  e && (
                    <span className="mt-auto pt-3">
                      <span className="block font-display text-xl leading-tight tabular">{money(e.mid, f.currency)}</span>
                      <span className="text-sm text-ink-soft">per person, usually</span>
                    </span>
                  )
                );
              }}
            />
            <p className="-mt-3 text-sm text-ink-soft">
              {priceOf("comfort")
                ? `Typical cost for ${plural(people, "person", "people")} and ${plural(days, "day")}, with the journey, stays, food and sights. A guide, not a quote.`
                : "Once we've found both places on the map, each style shows what it usually costs per person."}
            </p>
            <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
              <Input
                label="Total budget for the whole group"
                name="budget"
                inputMode="decimal"
                value={f.budget}
                onChange={(e) => set("budget", e.target.value)}
                error={errors.budget}
                placeholder="e.g. 40000"
                hint={
                  budget > 0 && days && people
                    ? `That's ${money(budget / people, f.currency)} per person, or ${money(budget / people / days, f.currency)} a day.`
                    : "Including getting there, stays, food and activities."
                }
              />
              <Select label="Currency" name="currency" value={f.currency} onChange={(e) => set("currency", e.target.value)} error={errors.currency}>
                {(meta?.currencies.length ? meta.currencies : DEFAULT_CURRENCIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            {price && people > 0 && (
              <BudgetCheck
                perPerson={budget > 0 ? budget / people : 0}
                people={people}
                estimate={price}
                currency={f.currency}
                style={TIERS.find((t) => t.value === f.budget_tier)!.label}
                cheaper={cheaper && { label: cheaper.label, pick: () => set("budget_tier", cheaper.value) }}
                onUse={(total) => set("budget", String(total))}
              />
            )}
            <Choice legend="Pace" name="pace" options={PACES} value={f.pace} onChange={(v) => set("pace", v)} art={(v) => <Ticks n={{ relaxed: 3, balanced: 5, packed: 8 }[v]} />} />
          </>
        )}

        {step === 3 && <Interests options={meta?.interests?.length ? meta.interests : DEFAULT_INTERESTS} value={f.interests} onChange={(v) => set("interests", v)} error={errors.interests} />}

        {step === 4 && <Requirements value={f.notes} onChange={(v) => set("notes", v)} error={errors.notes} />}

        {step === LAST && <Review
            f={f}
            days={days}
            onEdit={(n) => {
              setFromReview(true);
              goTo(n);
            }}
          />}

        {step === LAST && price && people > 0 && (
          <div className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-card p-5">
            <p>
              <strong className="font-display text-2xl">{money(price.low, f.currency)} to {money(price.high, f.currency)}</strong> per person is usual for this trip.
              {verdict(budget / people, price) === "short" && (
                <span className="mt-1 block font-semibold text-crimson">
                  You&apos;ve set {money(budget / people, f.currency)} each, so expect a tight plan or one that goes over.{" "}
                  <button type="button" onClick={() => goTo(2)} className="cursor-pointer underline underline-offset-4">
                    Change the budget
                  </button>
                </span>
              )}
            </p>
            <CostBar estimate={price} currency={f.currency} />
          </div>
        )}

        {step === LAST && serverError && (
          <Alert title="The plan wasn't started">
            {serverError.message}
            {serverError instanceof ApiError && Object.values(serverError.fields).length > 0 && `: ${Object.values(serverError.fields).join(" ")}`}
          </Alert>
        )}

        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-rule bg-paper py-4 max-sm:[&>button]:flex-1 sticky bottom-0 z-10">
          {step > 0 && (
            <Button variant="secondary" onClick={() => goTo(step - 1)}>
              Back
            </Button>
          )}
          <Button type="submit" loading={submitting} disabled={step === LAST && meta?.llm_configured === false}>
            {step === LAST ? "Create my plan" : fromReview ? "Save and review" : "Continue"}
          </Button>
          {step === LAST && meta?.llm_configured === false && <p className="text-sm text-ink-soft">Plan generation isn&apos;t set up on this server yet.</p>}
        </div>
      </form>
    </div>
  );
}

function Choice<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  error,
  art,
  foot,
}: {
  legend: string;
  name: string;
  options: readonly { value: T; label: string; body: string }[];
  value: T | "";
  onChange: (v: T) => void;
  error?: string;
  /** A small drawing above the label. */
  art?: (v: T) => ReactNode;
  /** A line under the description, such as the price. */
  foot?: (v: T) => ReactNode;
}) {
  const errId = `${name}-error`;
  return (
    <fieldset aria-describedby={error ? errId : undefined} className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className={cx("grid gap-2", options.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-3")}>
        {options.map((o) => (
          <label
            key={o.value}
            className={cx(
              "relative flex cursor-pointer flex-col gap-0.5 rounded-[var(--radius-control)] border bg-card p-3.5 transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]",
              "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-rani",
              value === o.value ? "border-ink bg-marigold-soft shadow-[inset_0_0_0_1px_var(--color-ink)]" : error ? "border-crimson" : "border-ink/50 hover:border-ink/80",
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {art && <span className="mb-2 h-7 text-ink">{art(o.value)}</span>}
            <span className="flex items-center justify-between text-lg leading-tight font-bold">
              {o.label}
              {value === o.value && <CheckIcon className="pop size-4 text-rani" />}
            </span>
            <span className="text-sm leading-snug text-ink-soft">{o.body}</span>
            {foot?.(o.value)}
          </label>
        ))}
      </div>
      <FieldMessage id={name} error={error} />
    </fieldset>
  );
}

function Interests({ options, value, onChange, error }: { options: string[]; value: string[]; onChange: (v: string[]) => void; error?: string }) {
  const [custom, setCustom] = useState("");
  const [customError, setCustomError] = useState("");
  const full = value.length >= 8;
  const toggle = (i: string) => onChange(value.includes(i) ? value.filter((x) => x !== i) : [...value, i]);
  const extras = value.filter((v) => !options.includes(v));

  function add() {
    const t = custom.trim();
    if (t.length < 2 || t.length > 40) return setCustomError("An interest must be 2 to 40 characters.");
    if (value.some((v) => v.toLowerCase() === t.toLowerCase())) return setCustomError("You've already added that.");
    if (full) return setCustomError("You can pick up to 8 interests.");
    onChange([...value, t]);
    setCustom("");
    setCustomError("");
  }

  return (
    <fieldset aria-describedby={error ? "interests-error" : "interests-hint"} className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-semibold">What do you enjoy?</legend>
      <div className="flex flex-wrap gap-2">
        {[...options, ...extras].map((i) => {
          const on = value.includes(i);
          return (
            <label
              key={i}
              className={cx(
                "flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors duration-150",
                "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-rani",
                on ? "border-ink bg-ink text-paper" : "border-ink/50 bg-card hover:border-ink/80",
                !on && full && "cursor-not-allowed opacity-50",
              )}
            >
              <input type="checkbox" name="interests" className="sr-only" checked={on} disabled={!on && full} onChange={() => toggle(i)} />
              {on && <CheckIcon className="size-3.5" />}
              {i}
            </label>
          );
        })}
      </div>
      <FieldMessage id="interests" error={error} hint={`${value.length} of 8 chosen.`} />
      <div className="flex items-end gap-2">
        <Input
          label="Add your own"
          optional
          value={custom}
          maxLength={40}
          onChange={(e) => {
            setCustom(e.target.value);
            setCustomError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          error={customError}
          placeholder="e.g. stepwells"
          className="flex-1"
        />
        <Button variant="secondary" onClick={add} className={customError ? "mb-7" : undefined} disabled={full}>
          Add
        </Button>
      </div>
    </fieldset>
  );
}

function Requirements({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const add = (q: string) => {
    if (value.toLowerCase().includes(q.toLowerCase())) return;
    const t = value.trimEnd();
    onChange((t ? `${t}${/[.!?]$/.test(t) ? "" : "."} ` : "") + `${q}.`);
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[var(--radius-card)] border border-marigold/40 bg-marigold-soft/60 p-4 text-sm text-ink-soft">
        <p className="font-semibold text-ink">The planner follows these as rules, not suggestions.</p>
        <p className="mt-1">
          Say who is going, ages, diets, what to skip and what matters most. Every day, activity and meal is checked against it.
        </p>
      </div>
      <Textarea
        label="Describe your group and what the plan must respect"
        optional
        name="notes"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error}
        hint={`${NOTES_MAX - value.length} characters left.`}
        maxLength={NOTES_MAX}
        rows={7}
        placeholder="e.g. A beach trip for 6 guys aged 21+. We want nightlife and clubs along with beaches and nature. Not too much into museums, but happy to see one in free time. The group is mixed veg and non-veg, so every food stop should have good options for both."
      />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">Quick add</p>
        <div className="flex flex-wrap gap-2">
          {QUICK.map(([label, q]) => {
            const on = value.toLowerCase().includes(q.toLowerCase());
            return (
              <button
                key={label}
                type="button"
                title={q}
                aria-pressed={on}
                onClick={() => add(q)}
                disabled={on}
                className={cx(
                  "min-h-10 rounded-full border px-3.5 py-1.5 text-left text-sm font-medium transition-colors duration-150",
                  on ? "border-ink bg-ink text-paper" : "border-ink/50 bg-card hover:border-ink/80 active:scale-[0.98]",
                )}
              >
                {on ? <CheckIcon className="mr-1 inline size-3.5 align-[-2px]" /> : "+ "}
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Review({ f, days, onEdit }: { f: PlanForm; days: number; onEdit: (step: number) => void }) {
  const row = (label: string, value: ReactNode, step: number) => (
    <div className="flex flex-col gap-1 border-b border-rule py-3 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="w-40 shrink-0 text-sm font-semibold text-ink-soft">{label}</dt>
      <dd className="flex-1">{value}</dd>
      <dd>
        <button type="button" onClick={() => onEdit(step)} className="text-sm font-semibold underline underline-offset-4 hover:text-rani-deep">
          Edit<span className="sr-only"> {label.toLowerCase()}</span>
        </button>
      </dd>
    </div>
  );
  const budget = Number(f.budget.replace(/,/g, ""));
  return (
    <dl className="border-t border-rule">
      {row("Route", `${f.origin.trim()} to ${f.destination.trim()}`, 0)}
      {row("Dates", f.start_date && f.end_date ? `${dateRange(f.start_date, f.end_date)} (${plural(days, "day")})` : "—", 0)}
      {row("Travellers", `${plural(Number(f.travelers), "person", "people")}, ${f.group_type}`, 1)}
      {row("Budget", <span className="tabular">{Number.isFinite(budget) ? money(budget, f.currency) : "—"} total, {f.budget_tier} style</span>, 2)}
      {row("Pace", f.pace, 2)}
      {row("Interests", f.interests.join(", ") || "—", 3)}
      {row("Requirements", f.notes.trim() ? <span className="whitespace-pre-line">{f.notes.trim()}</span> : "None", 4)}
    </dl>
  );
}

function People({ n, kids }: { n: number; kids?: boolean }) {
  return (
    <svg viewBox={`0 0 ${n * 15 + 3} 28`} className="h-7" fill="currentColor" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const small = kids && i === 1;
        return (
          <g key={i} transform={`translate(${i * 15 + 9} ${small ? 9 : 0}) scale(${small ? 0.68 : 1})`} className={i % 2 ? "text-rani" : undefined}>
            <circle cy="6.5" r="5" />
            <path d="M-7.5 28v-6a7.5 7.5 0 0 1 15 0v6z" />
          </g>
        );
      })}
    </svg>
  );
}

/** A day as a line, with a stop for each thing you'd do. */
function Ticks({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 100 28" className="h-7 w-full max-w-28" aria-hidden="true">
      <path d="M4 14h92" stroke="var(--color-rule)" strokeWidth="3" strokeLinecap="round" />
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={6 + (88 * i) / (n - 1)} cy="14" r="5" fill="var(--color-lagoon)" />
      ))}
    </svg>
  );
}
