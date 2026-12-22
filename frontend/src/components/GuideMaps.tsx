"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DESTINATIONS, type Destination } from "@/lib/destinations";
import { Earth } from "./Earth";
import { Globe } from "./Globe";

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
