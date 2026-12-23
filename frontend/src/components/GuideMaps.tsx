"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DESTINATIONS, type Destination } from "@/lib/destinations";
import { Earth } from "./Earth";
import { Globe } from "./Globe";
import { useRoads } from "./TripMap";
import { Button, cx } from "./ui";

const PLACES = DESTINATIONS.map((d) => ({ id: d.slug, name: d.name, lng: d.lng, lat: d.lat }));

/** Every guide on the live Earth; a marker opens its guide. */
export function GuidesEarth({ className }: { className?: string }) {
  const router = useRouter();
  return <Earth places={PLACES} onSelect={(slug) => router.push(`/destinations/${slug}`)} className={className} />;
}

/** A guide's stops on the street map, with the list that drives it. */
export function GuideStops({ stops, name }: { stops: Destination["stops"]; name: string }) {
  const [focus, setFocus] = useState<string | null>(null);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <ol className="flex flex-col gap-2">
        {stops.map((s, i) => (
          <li key={s.name}>
            <button
              type="button"
              aria-pressed={focus === s.name}
              onClick={() => setFocus(s.name)}
              className="flex w-full cursor-pointer gap-4 rounded-[var(--radius-card)] border-2 border-transparent bg-card p-4 text-left transition-colors hover:border-ink/30 aria-pressed:border-rani"
            >
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-rani font-bold text-white">
                {i + 1}
              </span>
              <span>
                <span className="font-display block text-xl">{s.name}</span>
                <span className="text-ink-soft">{s.note}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <Globe
        label={`Map of places in ${name}`}
        className="h-96 max-lg:order-first lg:sticky lg:top-20 lg:h-[34rem]"
        focus={focus}
        onSelect={setFocus}
        scene={{ origin: null, destination: null, routes: [], pins: [], stops: stops.map((s, i) => ({ id: s.name, n: String(i + 1), color: "#c9175d", title: s.name, lng: s.lng, lat: s.lat })) }}
      />
    </div>
  );
}

const TOUR_MS = 5200;

/** The home page's live demo: a guide's stops joined along real streets. It walks through them until someone takes over. */
export function StopTour({ stops, name }: { stops: Destination["stops"]; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [seen, setSeen] = useState(false);
  const routes = useRoads(seen ? [{ color: "#c9175d", path: stops.map((s): [number, number] => [s.lng, s.lat]) }] : []);

  useEffect(() => {
    let started = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setSeen(true);
        if (e.isIntersecting && !started && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          started = true;
          setPlaying(true);
        } else if (!e.isIntersecting && started) setPlaying(false);
      },
      { threshold: 0.35 },
    );
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    // The first stop waits for the map's opening flight.
    const t = setTimeout(() => setAt((i) => (i + 1) % stops.length), at < 0 ? 3600 : TOUR_MS);
    return () => clearTimeout(t);
  }, [playing, at, stops.length]);

  const pick = (i: number) => {
    setPlaying(false);
    setAt(i);
  };
  return (
    <div ref={box} className="grid overflow-hidden rounded-[var(--radius-card)] border border-rule bg-card shadow-lift lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
      <div className="flex flex-col gap-3 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-2xl">A day in {name}</h3>
          <Button size="sm" variant="secondary" onClick={() => setPlaying((p) => !p)}>
            {playing ? "Pause" : "Play"}
          </Button>
        </div>
        <ol className="tour">
          {stops.map((s, i) => (
            <li key={s.name} data-on={i === at || undefined}>
              <button type="button" aria-pressed={i === at} onClick={() => pick(i)} className="flex w-full cursor-pointer gap-4 py-2.5 text-left">
                <span aria-hidden="true" className="tour-stop">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-display block text-xl leading-8">{s.name}</span>
                  <span className={cx("tour-note text-ink-soft", i === at && "tour-open")}>
                    <span>{s.note}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <Globe
        label={`Map of a day in ${name}`}
        className="h-80 rounded-none! max-lg:order-first sm:h-96 lg:h-auto lg:min-h-[36rem]"
        focus={stops[at]?.name ?? null}
        onSelect={(id) => pick(stops.findIndex((s) => s.name === id))}
        scene={{ origin: null, destination: null, routes, pins: [], stops: stops.map((s, i) => ({ id: s.name, n: String(i + 1), color: "#c9175d", title: s.name, lng: s.lng, lat: s.lat })) }}
      />
    </div>
  );
}
