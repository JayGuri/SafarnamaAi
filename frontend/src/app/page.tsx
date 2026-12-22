import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { HomeHero } from "@/components/HomeHero";
import { ButtonLink, cx } from "@/components/ui";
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

const STEPS = [
  ["You describe the trip", "Dates, who's going, the budget, what you enjoy, and any rules such as diet or step-free access."],
  ["We collect the facts", "The destination is found on OpenStreetMap, its Wikivoyage guide is read, and Open-Meteo gives the weather for your dates."],
  ["A language model drafts it", "First an outline, then each day separately, so a long trip still holds together."],
  ["Code checks the draft", "Each place is looked up near your destination. Anything we can't find is marked, and the budget is added up line by line."],
];

const AFTER = [
  ["Change it by asking", "Say “slower morning on day 2” or “vegetarian dinner”. Only the days that need it change, and you can restore any version."],
  ["Send one link", "Friends can open the plan and its map without an account."],
  ["Find company", "Publish the plan with a seat count and price per person, or join a trip someone else is running."],
  ["Keep the journal", "Add notes and photos along the way. Each one is pinned on the trip's map."],
];

export default function Home() {
  const month = new Date().getMonth() + 1;
  const monthName = new Intl.DateTimeFormat("en", { month: "long" }).format(new Date());
  const picks = DESTINATIONS.filter((d) => d.months.includes(month)).slice(0, 5);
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
                <Link href={`/destinations/${d.slug}`} className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] bg-card">
                  <span className={cx("relative block min-h-44 flex-1 overflow-hidden", i === 0 && "min-h-64")}>
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"}
                      className="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
                    />
                  </span>
                  <span className="flex flex-col p-4">
                    <span className={cx("font-display", i === 0 ? "text-3xl" : "text-xl")}>{d.name}</span>
                    <span className={cx("leading-snug text-ink-soft", i > 0 && "text-[0.97rem]")}>{d.line}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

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

      <section aria-labelledby="how" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <h2 id="how" className="max-w-3xl text-4xl sm:text-5xl">
          The AI writes the plan. It doesn&apos;t get the last word.
        </h2>
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="flex flex-col gap-2 border-t-4 border-ink pt-4">
              <h3 className="text-xl">
                {i + 1}. {title}
              </h3>
              <p className="text-ink-soft">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="after" className="bg-paper-deep">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]">
          <h2 id="after" className="text-4xl sm:text-5xl">
            After the first draft
          </h2>
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {AFTER.map(([title, body]) => (
              <div key={title}>
                <dt className="text-xl font-bold">{title}</dt>
                <dd className="mt-1 text-ink-soft">{body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-marigold">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
          <h2 className="text-4xl sm:text-5xl">Your plan takes a minute or two.</h2>
          <ButtonLink href="/plan" size="lg" variant="accent">
            Plan a trip
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
