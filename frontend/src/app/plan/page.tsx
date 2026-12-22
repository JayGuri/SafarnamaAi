"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { PlannerForm } from "@/components/PlannerForm";
import { RoutePreview } from "@/components/RoutePreview";
import { Alert, Button, PageHeader } from "@/components/ui";
import { api, ApiError, type TripOut, type TripRequest } from "@/lib/api";
import { useMe, useMeta } from "@/lib/hooks";
import { emptyForm, STEPS, type PlanForm } from "@/lib/validate";

const DRAFT = "safarnama:plan-draft";

type Draft = { form: PlanForm; step: number };

function readDraft(): string | null {
  try {
    return sessionStorage.getItem(DRAFT);
  } catch {
    return null;
  }
}

function parseDraft(raw: string | null): Draft | undefined {
  try {
    const d = raw ? (JSON.parse(raw) as Draft) : undefined;
    return d?.form ? { form: { ...emptyForm(), ...d.form }, step: Math.min(Math.max(Number(d.step) || 0, 0), STEPS.length - 1) } : undefined;
  } catch {
    return undefined;
  }
}

function saveDraft(draft: Draft | null) {
  try {
    if (draft) sessionStorage.setItem(DRAFT, JSON.stringify(draft));
    else sessionStorage.removeItem(DRAFT);
  } catch {
    /* private mode: the draft just isn't kept */
  }
}

const noSubscribe = () => () => {};

export default function PlanPage() {
  // The page is static; the fallback is the same form, so it shows before the address is read.
  return (
    <Suspense fallback={<Plan from="" to="" />}>
      <PlanFromAddress />
    </Suspense>
  );
}

/** /plan?from=Mumbai&to=Jaipur, as linked from the home page and the destination guides. */
function PlanFromAddress() {
  const q = useSearchParams();
  const from = (q.get("from") ?? "").slice(0, 120);
  const to = (q.get("to") ?? "").slice(0, 120);
  return <Plan key={`${from}|${to}`} from={from} to={to} />;
}

/** The form renders at once: sign-in and trip options load in the background, and sign-in is only
 *  needed when the plan is created (the draft survives the trip to the sign-in page). */
function Plan({ from, to }: { from: string; to: string }) {
  const meta = useMeta();
  const me = useMe();
  const router = useRouter();
  const qc = useQueryClient();
  // Server render has no draft; the browser's is read once, right after hydration (the form remounts via its key).
  const [readOnce] = useState(() => {
    const raw = readDraft(); // before the form's first autosave
    return () => raw;
  });
  const rawDraft = useSyncExternalStore(noSubscribe, readOnce, () => null);
  const initial = useMemo(() => {
    const d = parseDraft(rawDraft) ?? { form: emptyForm(), step: 0 };
    const changed = (from && from !== d.form.origin) || (to && to !== d.form.destination);
    return changed ? { form: { ...d.form, origin: from || d.form.origin, destination: to || d.form.destination }, step: 0 } : d;
  }, [rawDraft, from, to]);
  const [names, setNames] = useState({ origin: from, destination: to });
  const onDraft = useCallback((form: PlanForm, step: number) => {
    // Nothing typed yet: don't replace a saved draft with an empty form while the page is still starting up.
    if (form.origin || form.destination) saveDraft({ form, step });
    setNames({ origin: form.origin, destination: form.destination });
  }, []);

  const toSignIn = (form: PlanForm) => {
    saveDraft({ form, step: STEPS.length - 1 });
    router.push(`/signin?next=${encodeURIComponent("/plan")}`);
  };

  const create = useMutation({
    mutationFn: ({ req }: { req: TripRequest; form: PlanForm }) => api<TripOut>("/trips", { method: "POST", body: req }),
    onSuccess: (trip) => {
      saveDraft(null);
      qc.setQueryData(["trip", trip.id], trip);
      qc.invalidateQueries({ queryKey: ["trips"] });
      router.push(`/trips/${trip.id}`);
    },
    onError: (e, { form }) => {
      if (e instanceof ApiError && e.status === 401) {
        qc.setQueryData(["me"], null);
        toSignIn(form);
      }
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="flex flex-col gap-6 sm:gap-8">
          <PageHeader title="Plan a trip">Six short steps. Change anything before the plan is made, and refine it afterwards by chatting.</PageHeader>
          {me.data === null && (
            <p className="rounded-[var(--radius-card)] border border-rule bg-card px-4 py-3 text-sm text-ink-soft">
              Fill it in now. You&apos;ll{" "}
              <Link href="/signin?next=/plan" className="font-semibold text-ink underline underline-offset-4">
                sign in
              </Link>{" "}
              before the plan is created, and your answers are kept.
            </p>
          )}
          {meta.data?.llm_configured === false && (
            <Alert tone="notice" title="Plan generation isn't set up on this server">
              This server has no language model configured, so new plans can&apos;t be created yet.
            </Alert>
          )}
          {meta.isError && (
            <Alert
              tone="notice"
              title="Couldn't reach the planner yet"
              action={
                <Button size="sm" variant="secondary" onClick={() => meta.refetch()}>
                  Try again
                </Button>
              }
            >
              You can keep filling in the form. The server may be waking up, which takes up to a minute.
            </Alert>
          )}
          <PlannerForm
            key={rawDraft ? "draft" : "new"}
            meta={meta.data}
            initial={initial.form}
            initialStep={initial.step}
            submitting={create.isPending || create.isSuccess}
            serverError={create.error instanceof ApiError && create.error.status === 401 ? null : create.error}
            onSubmit={(req, form) => (me.data === null ? toSignIn(form) : create.mutate({ req, form }))}
            onDraft={onDraft}
          />
        </div>
        <RoutePreview
          origin={names.origin}
          destination={names.destination}
          className="max-lg:order-first lg:sticky lg:top-24 lg:h-[calc(100dvh-8rem)]"
        />
      </div>
    </div>
  );
}
