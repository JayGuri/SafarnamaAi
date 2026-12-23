"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ItineraryView } from "@/components/ItineraryView";
import { ProgressView } from "@/components/ProgressView";
import { RequireAuth } from "@/components/RequireAuth";
import { RoutePreview } from "@/components/RoutePreview";
import { panelProps, Tabs } from "@/components/Tabs";
import { TripMap } from "@/components/TripMap";
import {
  DeleteTripDialog,
  PublishDialog,
  RefineChat,
  RenameDialog,
  ShareDialog,
  VersionsDialog,
} from "@/components/TripTools";
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  cx,
  EmptyState,
  ErrorState,
  LoadingBlock,
} from "@/components/ui";
import { api, ApiError, errorMessage, type TripOut } from "@/lib/api";
import { dateRange, money, plural } from "@/lib/format";
import { toIcs } from "@/lib/ics";
import { isResourceId } from "@/lib/resource-id";

export default function TripPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {isResourceId(id) ? (
        <RequireAuth>{() => <TripLoader id={id} />}</RequireAuth>
      ) : (
        <EmptyState
          page
          title="Invalid trip link"
          action={<ButtonLink href="/trips">Your trips</ButtonLink>}
        >
          This trip URL isn&apos;t valid.
        </EmptyState>
      )}
    </div>
  );
}

function TripLoader({ id }: { id: string }) {
  const trip = useQuery({
    queryKey: ["trip", id],
    queryFn: () => api<TripOut>(`/trips/${encodeURIComponent(id)}`),
    refetchInterval: (q) =>
      q.state.data?.status === "generating" ? 1500 : false,
    refetchIntervalInBackground: true,
  });

  if (trip.isPending) return <LoadingBlock label="Loading trip" />;
  // A poll that fails while the plan is being made keeps the last known progress on screen.
  if (trip.isError && !trip.data) {
    if (trip.error instanceof ApiError && trip.error.status === 404)
      return (
        <EmptyState
          page
          title="Trip not found"
          action={<ButtonLink href="/trips">Go to my trips</ButtonLink>}
        >
          It may have been deleted, or it belongs to another account.
        </EmptyState>
      );
    return (
      <ErrorState
        error={trip.error}
        onRetry={() => trip.refetch()}
        title="The trip didn't load"
      />
    );
  }
  const t = trip.data!;
  return (
    <>
      <title>{`${t.title} | Safarnama`}</title>
      {t.status === "generating" && <Generating trip={t} />}
      {t.status === "failed" && <Failed trip={t} />}
      {t.status === "ready" && t.itinerary && <Workspace trip={t} />}
    </>
  );
}

function TripHeading({
  trip,
  children,
}: {
  trip: TripOut;
  children?: React.ReactNode;
}) {
  const it = trip.itinerary;
  const cover = it?.cover;
  const stops = it?.days.reduce((n, d) => n + d.items.length, 0) ?? 0;
  const gap = it ? Math.round(it.budget.estimated_total - it.budget.total_budget) : 0;
  const facts = [
    dateRange(trip.start_date, trip.end_date),
    it && plural(it.days.length, "day"),
    plural(trip.travelers, "traveller"),
    stops > 0 && plural(stops, "stop"),
    it && `about ${money(it.budget.per_person, it.budget.currency)} each`,
  ].filter(Boolean);
  return (
    <header className="overflow-hidden rounded-[var(--radius-card)] bg-card">
      <div className={cx("on-night relative isolate flex flex-col justify-end gap-2 bg-night p-5 text-white sm:p-8", cover && "min-h-72 md:min-h-96")}>
        {cover && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- remote Wikipedia photo of the destination */}
            <img crossOrigin="anonymous" src={cover.url} alt={trip.destination} className="absolute inset-0 -z-20 size-full object-cover" />
            <span aria-hidden="true" className="photo-shade-wide absolute inset-0 -z-10" />
            <a href={cover.page_url} target="_blank" rel="noopener noreferrer" className="no-print absolute top-3 right-3 rounded bg-night/80 px-2 py-0.5 text-xs text-white hover:underline">
              Photo: Wikipedia<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </>
        )}
        <Link href="/trips" className="no-print mb-auto w-fit rounded-full bg-night/80 px-3.5 py-1 font-semibold underline-offset-4 hover:underline">
          My trips
        </Link>
        <h1 className="mt-10 max-w-4xl text-4xl sm:text-6xl">{trip.title}</h1>
        <p className="text-xl">
          {trip.origin} to {trip.destination}
        </p>
      </div>
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <ul className="flex flex-wrap gap-x-6 gap-y-1 font-semibold" aria-label="Trip at a glance">
          {facts.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
          {it && gap !== 0 && (
            <li>
              <Badge tone={gap > 0 ? "danger" : "success"}>
                {money(Math.abs(gap), it.budget.currency)} {gap > 0 ? "over" : "under"} budget
              </Badge>
            </li>
          )}
        </ul>
        {children}
      </div>
    </header>
  );
}

/** Secondary trip actions in one small menu, so the header stays calm on phones. */
function MoreMenu({
  items,
}: {
  items: {
    label: string;
    onClick?: () => void;
    href?: string;
    danger?: boolean;
  }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative"
      onBlur={(e) =>
        !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)
      }
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        setOpen(false);
        e.currentTarget.querySelector("button")?.focus();
      }}
    >
      <Button
        size="sm"
        variant="secondary"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        More
      </Button>
      {open && (
        <div
          className="absolute left-0 z-40 mt-2 flex w-56 sm:right-0 sm:left-auto flex-col rounded-xl border border-rule bg-card p-1.5 shadow-lift motion-safe:animate-fade-in"
        >
          {items.map((m) =>
            m.href ? (
              <Link
                key={m.label}
                href={m.href}
                className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-paper"
                onClick={() => setOpen(false)}
              >
                {m.label}
              </Link>
            ) : (
              <button
                key={m.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  m.onClick?.();
                }}
                className={cx(
                  "cursor-pointer rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-paper",
                  m.danger && "text-crimson",
                )}
              >
                {m.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function Generating({ trip }: { trip: TripOut }) {
  return (
    <div className="flex flex-col gap-8">
      <TripHeading trip={trip} />
      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section
          aria-labelledby="progress-title"
          className="flex flex-col gap-4"
        >
          <h2 id="progress-title" className="text-3xl">
            Making your plan
          </h2>
          <ProgressView progress={trip.progress} />
        </section>
        <div className="flex flex-col gap-4">
          <RoutePreview
            origin={trip.origin}
            destination={trip.destination}
            className="lg:h-[28rem]"
          />
          <p className="text-ink-soft">
            This usually takes a minute or two. You can leave this page: the
            plan keeps going and will be in My trips when it&apos;s ready.
          </p>
        </div>
      </div>
    </div>
  );
}

function Failed({ trip }: { trip: TripOut }) {
  const qc = useQueryClient();
  const [del, setDel] = useState(false);
  const retry = useMutation({
    mutationFn: () =>
      api<TripOut>(`/trips/${trip.id}/retry`, { method: "POST" }),
    onSuccess: (t) => qc.setQueryData(["trip", trip.id], t),
  });
  return (
    <div className="flex flex-col gap-8">
      <TripHeading trip={trip} />
      <Alert
        title="This plan couldn't be made"
        action={
          <div className="flex gap-2">
            <Button onClick={() => retry.mutate()} loading={retry.isPending}>
              Try again
            </Button>
            <Button variant="secondary" onClick={() => setDel(true)}>
              Delete
            </Button>
          </div>
        }
      >
        {trip.error ?? trip.progress.message}
      </Alert>
      {retry.isError && (
        <Alert title="Retry didn't start">{errorMessage(retry.error)}</Alert>
      )}
      <DeleteTripDialog trip={trip} open={del} onClose={() => setDel(false)} />
    </div>
  );
}

function downloadIcs(trip: TripOut) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([toIcs(trip.itinerary!, trip.id)], { type: "text/calendar" }));
  a.download = `${trip.title.replace(/[^\p{L}\p{N} -]/gu, "").trim() || "trip"}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

type Panel = "plan" | "map" | "chat";
const isWide = () => window.matchMedia("(min-width: 1024px)").matches;
const scrollToStop = (id: string) => document.getElementById(`stop-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
type DialogName = "" | "rename" | "share" | "versions" | "publish" | "delete";

function Workspace({ trip }: { trip: TripOut }) {
  const it = trip.itinerary!;
  const [tab, setTab] = useState<Panel>("plan");
  const [day, setDay] = useState<number | "all">("all");
  const [dialog, setDialog] = useState<DialogName>("");
  const [focus, setFocus] = useState<string | null>(null);
  const close = () => setDialog("");
  // Panels differ in height, so a phone would otherwise be left at the footer after switching from deep in the plan.
  const show = (p: Panel) => {
    setTab(p);
    if (isWide()) return;
    requestAnimationFrame(() =>
      p === "plan" && focus
        ? scrollToStop(focus)
        : document.getElementById("trip-panels")?.scrollIntoView({ block: "start" }),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <TripHeading trip={trip}>
        <div className="no-print flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setDialog("share")}>
            {trip.share_id ? "Shared" : "Share"}
          </Button>
          <ButtonLink
            size="sm"
            variant="secondary"
            href={`/trips/${trip.id}/journal`}
          >
            Journal
          </ButtonLink>
          <MoreMenu
            items={[
              {
                label: `Versions${trip.version ? ` (v${trip.version})` : ""}`,
                onClick: () => setDialog("versions"),
              },
              trip.listing_id
                ? {
                    label: "View group trip",
                    href: `/community/${trip.listing_id}`,
                  }
                : {
                    label: "Publish as a group trip",
                    onClick: () => setDialog("publish"),
                  },
              { label: "Rename", onClick: () => setDialog("rename") },
              { label: "Add to calendar", onClick: () => downloadIcs(trip) },
              { label: "Print", onClick: () => window.print() },
              {
                label: "Delete trip",
                onClick: () => setDialog("delete"),
                danger: true,
              },
            ]}
          />
        </div>
      </TripHeading>
      {trip.listing_id && (
        <p className="no-print -mt-2">
          <Badge tone="marigold">Published as a group trip</Badge>
        </p>
      )}

      <Tabs
        className="no-print sticky top-[4.6rem] z-30 shadow-lift lg:hidden"
        idPrefix="trip"
        label="Trip views"
        value={tab}
        onChange={show}
        tabs={[
          { id: "plan", label: "Plan" },
          { id: "map", label: "Map" },
          { id: "chat", label: "Changes" },
        ]}
      />

      <div id="trip-panels" className="grid scroll-mt-36 gap-8 lg:scroll-mt-20 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        <div
          {...panelProps("trip", "plan")}
          className={cx("print-show", tab !== "plan" && "hidden", "lg:block")}
        >
          <ItineraryView
            it={it}
            onShowDay={(d) => {
              setDay(d);
              show("map");
            }}
            focus={focus}
            onFocus={(id) => {
              setFocus(id);
              if (tab !== "map") show("map");
            }}
          />
        </div>
        <div className="no-print flex flex-col gap-4 lg:sticky lg:top-20 lg:h-[calc(100dvh-6rem)]">
          <Tabs
            className="hidden lg:flex"
            idPrefix="side"
            panelPrefix="trip"
            label="Beside the plan"
            value={tab === "chat" ? "chat" : "map"}
            onChange={setTab}
            tabs={[
              { id: "map", label: "Map" },
              { id: "chat", label: "Ask for changes" },
            ]}
          />
          <div
            {...panelProps("trip", "map")}
            className={cx(
              tab !== "map" && "hidden",
              tab !== "chat" && "lg:block",
              "lg:min-h-0 lg:flex-1",
            )}
          >
            <TripMap
              itinerary={it}
              day={day}
              onDayChange={setDay}
              focus={focus}
              onSelect={(id) => {
                setFocus(id);
                // On phones the plan is on another tab; the card's own button goes there.
                scrollToStop(id);
              }}
              onOpen={(id) => {
                if (!isWide()) setTab("plan");
                requestAnimationFrame(() => scrollToStop(id));
              }}
              className="h-[60dvh] min-h-[320px] lg:h-auto lg:min-h-0 lg:flex-1"
            />
          </div>
          <div
            {...panelProps("trip", "chat")}
            className={cx(
              tab !== "chat" && "hidden",
              "lg:min-h-0 lg:flex-1",
            )}
          >
            <RefineChat trip={trip} />
          </div>
        </div>
      </div>

      <RenameDialog
        key={`rename-${dialog === "rename"}`}
        trip={trip}
        open={dialog === "rename"}
        onClose={close}
      />
      <ShareDialog trip={trip} open={dialog === "share"} onClose={close} />
      <VersionsDialog
        trip={trip}
        open={dialog === "versions"}
        onClose={close}
      />
      <PublishDialog key={trip.title} trip={trip} open={dialog === "publish"} onClose={close} />
      <DeleteTripDialog
        trip={trip}
        open={dialog === "delete"}
        onClose={close}
      />
    </div>
  );
}
