"use client";

import type { ReactNode } from "react";
import { ApiError, type Place } from "@/lib/api";
import { distanceKm } from "@/lib/geo";
import { usePlace } from "@/lib/hooks";
import { Globe, type GlobePoint } from "./Globe";
import { cx } from "./ui";

/** Type where you're going and the globe flies there and draws the route. */
export function RoutePreview({ origin, destination, className, bleed, children }: { origin: string; destination: string; className?: string; /** Edge to edge, with `children` and the caption laid over the map on wide screens. */ bleed?: boolean; children?: ReactNode }) {
  const o = usePlace(origin);
  const d = usePlace(destination);
  const point = (p?: Place): GlobePoint | null => (p ? { lng: p.lng, lat: p.lat, title: p.name, detail: p.country ?? undefined } : null);
  const from = point(o.data);
  const to = point(d.data);
  const missing = [
    [o.error, origin],
    [d.error, destination],
  ].filter(([e]) => e instanceof ApiError && e.code === "place_not_found");
  const finding = [o.isFetching && origin.trim(), d.isFetching && destination.trim()].filter(Boolean);
  const unsure = [o.error && origin, d.error && destination].filter(Boolean);
  let caption = "Fill in where you're travelling from and to, and your route appears here.";
  if (from && to) caption = `${from.title} to ${to.title} is about ${Math.round(distanceKm([from.lng, from.lat], [to.lng, to.lat])).toLocaleString("en-IN")} km as the crow flies.`;
  else if (from || to) caption = `${(from ?? to)!.title} is on the globe. Add the other end of the trip to see the route.`;
  if (unsure.length) caption = `${unsure.join(" and ")} can't be shown on the map just now. You can carry on planning.`;
  if (finding.length) caption = `Finding ${finding.join(" and ")}…`;
  return (
    <aside aria-label="Your route" className={cx("relative flex flex-col gap-2", className)}>
      <Globe scene={{ origin: from, destination: to, stops: [], routes: [], pins: [] }} label="Route map" coveredBelow={children ? 230 : 0} className={cx("min-h-0", bleed ? "h-64 rounded-none! sm:h-80 lg:h-full" : "h-48 sm:h-96 lg:h-auto lg:flex-1")} />
      {children && <div className="absolute inset-x-5 bottom-12 mx-auto max-w-xl max-lg:hidden">{children}</div>}
      <p className={cx("text-sm text-ink-soft", bleed && "px-4 sm:px-6 lg:absolute lg:top-4 lg:left-30 lg:max-w-[calc(100%-12rem)] lg:rounded-full lg:bg-card lg:px-4 lg:py-2 lg:text-ink lg:shadow-lift")} aria-live="polite">
        {missing.length ? `We couldn't find ${missing.map(([, m]) => `“${m}”`).join(" or ")}. Check the spelling, or add the country.` : caption}
      </p>
    </aside>
  );
}
