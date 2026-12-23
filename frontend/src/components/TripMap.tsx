"use client";

import { useQuery } from "@tanstack/react-query";
import type { Itinerary } from "@/lib/api";
import { plural } from "@/lib/format";
import { dayColor } from "@/lib/geo";
import { Globe, type GlobeRoute, type GlobeScene } from "./Globe";
import { stopNumbers } from "./ItineraryView";
import { cx } from "./ui";

export type Pin = { id: string; name: string; lat: number; lng: number };

/** What the globe draws for a day filter. Pure, so it can be tested without WebGL. */
export function mapData(it: Itinerary | null, day: number | "all", pins: Pin[] = []): GlobeScene & { count: number } {
  const stops: GlobeScene["stops"] = [];
  const routes: GlobeScene["routes"] = [];
  for (const d of it?.days ?? []) {
    if (day !== "all" && d.day !== day) continue;
    const nums = stopNumbers(d);
    const color = dayColor(d.day);
    const line: [number, number][] = [];
    for (const item of d.items) {
      const n = nums.get(item.id);
      if (!n || !item.location) continue;
      line.push([item.location.lng, item.location.lat]);
      stops.push({
        id: item.id,
        lng: item.location.lng,
        lat: item.location.lat,
        n: String(n),
        color,
        title: item.title,
        detail: `Day ${d.day} at ${item.start_time}`,
        image: item.image?.url ?? null,
      });
    }
    if (line.length > 1) routes.push({ color, path: line });
  }
  // Stays go on as unnumbered beds, but only for the whole trip: a day filter is about that day's walk.
  const stays = day === "all" ? (it?.lodging ?? []).filter((l) => l.verified && l.location) : [];
  const end = (p: { lng: number; lat: number; name: string }) => ({ lng: p.lng, lat: p.lat, title: p.name });
  return {
    origin: it ? end(it.origin) : null,
    destination: it ? end(it.destination) : null,
    stops,
    routes,
    pins: [
      ...pins.map((p) => ({ lng: p.lng, lat: p.lat, title: p.name, detail: "Journal entry" })),
      ...stays.map((l) => ({ lng: l.location!.lng, lat: l.location!.lat, title: l.name, detail: `Stay, ${l.area}`, stay: true })),
    ],
    count: stops.length,
  };
}

/**
 * Day routes along real streets from the public OSRM router (OpenStreetMap data). Any day it can't route keeps
 * its straight line between stops, so the map never waits on it.
 */
export function useRoads(routes: GlobeRoute[]): GlobeRoute[] {
  const q = useQuery({
    queryKey: ["roads", routes],
    enabled: routes.length > 0,
    staleTime: Infinity,
    retry: false,
    queryFn: ({ signal }) =>
      Promise.all(
        routes.map(async (r) => {
          try {
            const coords = r.path.map(([lng, lat]) => `${lng.toFixed(5)},${lat.toFixed(5)}`).join(";");
            const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`, { signal });
            if (!res.ok) return r;
            const line = (await res.json()).routes?.[0]?.geometry?.coordinates as [number, number][] | undefined;
            return line && line.length > 1 ? { ...r, path: line } : r;
          } catch {
            return r;
          }
        }),
      ),
  });
  return q.data ?? routes;
}

/** The trip on the map: the route there, numbered stops for verified places, stays and optional journal pins. Everything here is also in the plan list. */
export function TripMap({
  itinerary,
  pins = [],
  day = "all",
  onDayChange,
  focus,
  onSelect,
  onOpen,
  className = "h-[420px]",
}: {
  itinerary: Itinerary | null;
  pins?: Pin[];
  day?: number | "all";
  onDayChange?: (d: number | "all") => void;
  focus?: string | null;
  onSelect?: (id: string) => void;
  /** Adds "See in plan" to a stop's card. */
  onOpen?: (id: string) => void;
  className?: string;
}) {
  const { count, ...scene } = mapData(itinerary, day, pins);
  const routes = useRoads(scene.routes);
  const days = itinerary?.days ?? [];
  return (
    <div className="flex h-full flex-col gap-3">
      {onDayChange && days.length > 0 && (
        <div role="radiogroup" aria-label="Days on the map" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {(["all", ...days.map((d) => d.day)] as const).map((v) => {
            const on = day === v;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={on}
                title={v === "all" ? "Whole trip" : days.find((d) => d.day === v)?.theme}
                onClick={() => onDayChange(v)}
                className={cx(
                  "flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors duration-150",
                  on ? "border-ink bg-ink text-white" : "border-ink/20 bg-card text-ink hover:border-ink",
                )}
              >
                {v !== "all" && <span aria-hidden="true" className="size-3 rounded-full border border-white" style={{ background: dayColor(v) }} />}
                {v === "all" ? "All days" : `Day ${v}`}
              </button>
            );
          })}
        </div>
      )}
      <Globe scene={{ ...scene, routes }} label="Trip map" className={className} focus={focus} onSelect={onSelect} onOpen={onOpen} />
      <p className="text-sm text-ink-soft">
        {count > 0
          ? `${plural(count, "place")} on the map. Any we couldn't verify are only in the plan.`
          : pins.length
            ? `${plural(pins.length, "journal entry", "journal entries")} on the map.`
            : "There are no verified places to show here."}
      </p>
    </div>
  );
}
