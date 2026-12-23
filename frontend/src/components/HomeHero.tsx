"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DESTINATIONS, photoOf } from "@/lib/destinations";
import { distanceKm } from "@/lib/geo";
import { findCity } from "@/lib/places";
import { CityInput } from "./CityInput";
import { Earth, type EarthPlace } from "./Earth";
import { Button } from "./ui";

const GUIDES: EarthPlace[] = DESTINATIONS.map((d) => ({ id: d.name, name: d.name, lng: d.lng, lat: d.lat }));
const locate = (typed: string): EarthPlace | null => {
  const c = findCity(typed);
  return c ? (GUIDES.find((g) => g.id === c.name) ?? { id: c.name, name: c.name, lng: c.lng, lat: c.lat }) : null;
};

/** The home page's opening: the real Earth, lit by the sun where it is right now, and the start of the planner. */
export function HomeHero() {
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const origin = locate(from);
  const dest = locate(to);
  const guide = dest && DESTINATIONS.find((d) => d.name === dest.id);
  const places = [...GUIDES, ...[origin, dest].filter((p): p is EarthPlace => !!p && !GUIDES.includes(p))];

  return (
    <section className="on-night relative isolate overflow-hidden bg-night text-white">
      <div className="mx-auto grid max-w-7xl px-4 pt-24 pb-8 sm:px-6 lg:min-h-[min(56rem,100svh)] lg:content-center lg:gap-8 lg:pt-20">
        <div className="z-10 flex flex-col gap-5 lg:max-w-[31rem]">
          <h1 className="text-[2.6rem] leading-[1.02] sm:text-6xl">Pick a place. Get every day planned.</h1>
          <p className="max-w-md text-lg text-balance text-white/85">
            Safarnama is a free AI trip planner. It drafts your days, checks every place on the map and adds up what it will cost.
          </p>
        </div>
        <Earth
          places={places}
          selected={dest}
          origin={origin && origin.id !== dest?.id ? origin : null}
          onSelect={(id) => {
            const c = findCity(id);
            setTo(c ? `${c.name}, ${c.country}` : id);
          }}
          className="-mx-4 aspect-square max-h-[30rem] sm:-mx-6 lg:absolute! lg:inset-y-0 lg:right-[-14%] lg:left-[24%] lg:mx-0 lg:aspect-auto lg:max-h-none"
          pauseClassName="right-4 bottom-2 lg:right-[18%] lg:bottom-14"
        />
        <form
          className="z-10 flex flex-col gap-4 rounded-[var(--radius-card)] bg-card p-4 text-ink sm:p-5 lg:max-w-[31rem]"
          onSubmit={(e) => {
            e.preventDefault();
            const q = new URLSearchParams();
            if (from.trim()) q.set("from", from.trim());
            if (to.trim()) q.set("to", to.trim());
            router.push(`/plan${q.size ? `?${q}` : ""}`);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <CityInput label="From" name="from" value={from} onChange={setFrom} placeholder="Mumbai" />
            <CityInput label="To" name="to" value={to} onChange={setTo} placeholder="Anywhere" />
          </div>
          <div aria-live="polite" className="flex min-h-16 items-center gap-3">
            {guide ? (
              <>
                <Image src={photoOf(guide).src} alt="" width={64} height={64} sizes="64px" className="size-16 shrink-0 rounded-lg object-cover" />
                <p className="text-[0.97rem] leading-snug">
                  {guide.line}. <LocalTime tz={guide.tz} place={guide.name} />{" "}
                  <Link href={`/destinations/${guide.slug}`} className="font-semibold text-rani underline underline-offset-4">
                    Read the guide
                  </Link>
                </p>
              </>
            ) : (
              <p className="text-ink-soft">
                {dest && origin && dest.id !== origin.id
                  ? `${origin.name} to ${dest.name} is about ${Math.round(distanceKm([origin.lng, origin.lat], [dest.lng, dest.lat])).toLocaleString("en-IN")} km as the crow flies.`
                  : dest
                    ? `${dest.name} is on the globe. Add where you're starting from to see the route.`
                    : "Turn the globe and choose a marker, or type any city."}
              </p>
            )}
          </div>
          <Button type="submit" size="lg" className="w-full">
            {dest ? `Plan ${dest.name}` : "Start planning"}
          </Button>
        </form>
      </div>
      <p className="pointer-events-none px-4 pb-4 text-center text-sm text-white/75 lg:absolute lg:right-6 lg:bottom-0 lg:text-right">
        The bright side is where it&apos;s daytime right now.
      </p>
    </section>
  );
}

/** Only shown after a choice in the browser, so there is no server time to disagree with. */
function LocalTime({ tz, place }: { tz: string; place: string }) {
  const now = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: tz }).format(new Date());
  return (
    <span className="tabular">
      It&apos;s {now} in {place}.
    </span>
  );
}
