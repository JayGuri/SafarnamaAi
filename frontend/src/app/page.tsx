import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { HomeCost } from "@/components/HomeCost";
import { HomeHero } from "@/components/HomeHero";
import { ButtonLink, CheckIcon, cx } from "@/components/ui";
import { DESTINATIONS, photoOf } from "@/lib/destinations";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export const revalidate = 86400; // the "good to go this month" picks follow the calendar

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "TravelApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
};

const STEPS: [title: string, body: string, example: ReactNode][] = [
  [
    "You describe the trip",
    "Dates, who's going, what you enjoy, and any rules such as diet or step-free access. You see the usual cost as you go.",
    <p key="e" className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-ink">Sri Lanka, 6 days, four friends. Beaches, no museums, half of us vegetarian.</p>,
  ],
  [
    "We collect the facts",
    "The weather for your dates, the destination's Wikivoyage guide, and where it all is.",
    <ul key="e" className="flex flex-wrap gap-2">
      {["24 to 31 °C", "Dry on the south coast", "Guide found"].map((t) => (
        <li key={t} className="rounded-full border border-white/50 px-3.5 py-1.5 font-semibold">{t}</li>
      ))}
    </ul>,
  ],
  [
    "AI drafts each day",
    "First an outline, then each day on its own, with a spending limit so the total stays near your budget.",
    <ol key="e" className="flex flex-col gap-1.5">
      {[["Day 1", "Colombo", "bg-rani"], ["Day 2", "Sigiriya", "bg-lagoon"], ["Day 3", "Kandy", "bg-[#9a5b00]"]].map(([d, t, c]) => (
        <li key={d} className="flex items-center gap-3 rounded-lg bg-white px-3 py-1.5 text-ink">
          <span className={`rounded-md px-2 text-sm font-bold text-white ${c}`}>{d}</span>
          <span className="font-semibold">{t}</span>
        </li>
      ))}
    </ol>,
  ],
  [
    "Code checks the draft",
    "Every place is looked up on the map and every cost is added up. Anything we can't find is marked.",
    <ul key="e" className="flex flex-col gap-1.5 font-semibold">
      {["Sigiriya is on the map", "Temple of the Tooth is on the map", "Costs added up"].map((t) => (
        <li key={t} className="flex items-center gap-2.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-marigold text-ink"><CheckIcon className="size-3.5" /></span>
          {t}
        </li>
      ))}
    </ul>,
  ],
];

export default function Home() {
  const month = new Date().getMonth() + 1;
  const monthName = new Intl.DateTimeFormat("en", { month: "long" }).format(new Date());
  const picks = DESTINATIONS.filter((d) => d.months.includes(month)).slice(0, 5);
  const journal = DESTINATIONS.find((d) => d.slug === "varanasi") ?? DESTINATIONS[0];
  const featured = process.env.NEXT_PUBLIC_FEATURED_SHARE_ID;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <HomeHero />

      <section aria-labelledby="season" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 id="season" className="text-4xl sm:text-5xl">
            Good to go in {monthName}
          </h2>
          <Link href="/destinations" className="font-semibold text-rani underline underline-offset-4">
            All {DESTINATIONS.length} guides
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:auto-rows-[17rem] lg:grid-cols-4">
          {picks.map((d, i) => {
            const photo = photoOf(d);
            return (
              <li key={d.slug} className={cx(i === 0 && "sm:col-span-2 lg:row-span-2")}>
                <Link href={`/destinations/${d.slug}`} className={cx("group relative isolate flex h-full min-h-64 flex-col justify-end overflow-hidden rounded-[var(--radius-card)] bg-night text-white", i === 0 && "min-h-96")}>
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"}
                    className="-z-20 object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
                  />
                  <span aria-hidden="true" className="photo-shade absolute inset-0 -z-10" />
                  <span className={cx("flex flex-col gap-1 p-4", i === 0 && "sm:p-7")}>
                    <span className={cx("font-display", i === 0 ? "text-5xl sm:text-6xl" : "text-2xl")}>{d.name}</span>
                    <span className={cx("leading-snug", i === 0 ? "text-lg" : "text-[0.97rem]")}>{d.line}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <HomeCost />

      <section aria-labelledby="see" className="bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]">
          <div className="flex flex-col items-start gap-4">
            <h2 id="see" className="text-4xl sm:text-5xl">
              The plan and the map move together
            </h2>
            <p className="text-lg text-ink-soft">
              Every day has its own colour and follows real streets. Choose a stop and the map flies to it; choose a marker and the plan scrolls to
              that hour, with the photo, the cost and a tip.
            </p>
            {featured && (
              <ButtonLink href={`/s/${encodeURIComponent(featured)}`} variant="accent">
                Open a finished plan
              </ButtonLink>
            )}
          </div>
          <figure className="flex flex-col gap-2">
          <Image
            src="/images/trip.webp"
            alt="A finished three-day Jaipur plan: photo cards for each stop on the left, and the day's route on a street map on the right"
            width={1600}
            height={1000}
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="rounded-[var(--radius-card)] border border-rule shadow-lift"
          />
          <figcaption className="text-sm text-ink-soft">
            City Palace photo by{" "}
            <a className="underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:Chandra_Mahal,_City_Palace,_Jaipur,_20191218_0951_9043.jpg">
              Jakub Hałun
            </a>
            ,{" "}
            <a className="underline underline-offset-4" href="https://creativecommons.org/licenses/by-sa/4.0">
              CC BY-SA 4.0
            </a>
          </figcaption>
          </figure>
        </div>
      </section>

      <section aria-labelledby="how" className="on-night overflow-hidden bg-night text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
          <h2 id="how" className="max-w-4xl text-4xl sm:text-6xl">
            The AI writes the plan. It doesn&apos;t get the last word.
          </h2>
          <ol className="how mt-14 grid gap-y-12 lg:grid-cols-4 lg:gap-x-8">
            {STEPS.map(([title, body, example], i) => (
              <li key={title} className="how-step">
                <span aria-hidden="true" className="how-stop">{i + 1}</span>
                <h3 className="text-2xl">{title}</h3>
                <p className="mt-2 text-white/85">{body}</p>
                <div className="mt-5">{example}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="after" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <h2 id="after" className="max-w-3xl text-4xl sm:text-6xl">
          Then make it yours
        </h2>
        <div className="mt-12 grid gap-4 lg:grid-cols-6">
          <Tile className="bg-marigold lg:col-span-4" title="Change it by asking" body="Only the days that need it change, and you can bring back any version.">
            <div className="flex flex-col gap-2">
              <p className="self-end rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-white">Slower morning on day 2, and find us a vegetarian dinner</p>
              <p className="self-start rounded-2xl rounded-bl-sm bg-white px-4 py-2.5">Day 2 now starts at ten, with dinner at a vegetarian place near your hotel.</p>
            </div>
          </Tile>
          <Tile className="bg-lagoon text-white lg:col-span-2" title="Send one link" body="Friends open the plan and its map without an account.">
            <p aria-hidden="true" className="flex items-center justify-between gap-3 rounded-full bg-white py-1.5 pr-1.5 pl-4 text-ink">
              <span className="truncate">Your trip&apos;s link</span>
              <span className="rounded-full bg-ink px-3.5 py-1.5 text-sm font-bold text-white">Copy</span>
            </p>
          </Tile>
          <Tile className="bg-leaf text-white lg:col-span-2" title="Find company" body="Publish the plan with a seat count and a price each, or join a trip someone else is running.">
            <p className="flex gap-1.5" role="img" aria-label="Example: four of six seats taken">
              {[1, 1, 1, 1, 0, 0].map((on, i) => (
                <span key={i} className={cx("size-8 rounded-full border-2 border-white", on === 1 && "bg-white")} />
              ))}
            </p>
          </Tile>
          <div className="relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-[var(--radius-card)] bg-night p-6 text-white sm:p-8 lg:col-span-4">
            <Image src={photoOf(journal).src} alt={photoOf(journal).alt} fill sizes="(min-width: 1024px) 66vw, 100vw" className="-z-20 object-cover" />
            <span aria-hidden="true" className="photo-shade absolute inset-0 -z-10" />
            <h3 className="text-3xl">Keep the journal</h3>
            <p className="mt-1 max-w-md text-lg">Add notes and photos along the way. Each one is pinned on the trip&apos;s map.</p>
          </div>
        </div>
      </section>

      <section className="bg-marigold">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
          <h2 className="text-4xl sm:text-6xl">Your plan takes a minute or two.</h2>
          <ButtonLink href="/plan" size="lg" variant="accent">
            Plan a trip
          </ButtonLink>
        </div>
      </section>
    </>
  );
}

function Tile({ title, body, className, children }: { title: string; body: string; className: string; children?: ReactNode }) {
  return (
    <div className={cx("flex min-h-64 flex-col justify-between gap-8 rounded-[var(--radius-card)] p-6 sm:p-8", className)}>
      <div>
        <h3 className="text-3xl">{title}</h3>
        <p className="mt-1 max-w-md text-lg">{body}</p>
      </div>
      {children}
    </div>
  );
}
