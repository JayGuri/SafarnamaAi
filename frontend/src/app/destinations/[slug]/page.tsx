import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { GuideStops } from "@/components/GuideMaps";
import { ButtonLink, cx } from "@/components/ui";
import { DESTINATIONS, getDestination, MONTH_NAMES, photoOf, planHref } from "@/lib/destinations";
import { distanceKm } from "@/lib/geo";
import { SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => DESTINATIONS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = getDestination((await params).slug);
  if (!d) return {};
  const title = `${d.name} trip guide: best time to visit and what to see`;
  const description = `${d.line}. Plan ${d.days[0]} to ${d.days[1]} days in ${d.name}, ${d.country}: the best months, ${d.stops.length} places on the map, food and how to get around.`;
  const photo = photoOf(d);
  return {
    title,
    description,
    alternates: { canonical: `/destinations/${d.slug}` },
    openGraph: { title, description, images: [{ url: photo.src, width: photo.width, height: photo.height, alt: photo.alt }] },
  };
}

export default async function DestinationPage({ params }: Props) {
  const d = getDestination((await params).slug);
  if (!d) notFound();
  const photo = photoOf(d);
  const near = DESTINATIONS.filter((x) => x !== d)
    .sort((a, b) => distanceKm([d.lng, d.lat], [a.lng, a.lat]) - distanceKm([d.lng, d.lat], [b.lng, b.lat]))
    .slice(0, 3);
  const url = `${SITE_URL}/destinations/${d.slug}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "TouristDestination",
      name: d.name,
      description: d.intro,
      url,
      image: `${SITE_URL}${photo.src}`,
      geo: { "@type": "GeoCoordinates", latitude: d.lat, longitude: d.lng },
      containedInPlace: { "@type": "Country", name: d.country },
      includesAttraction: d.stops.map((s) => ({ "@type": "TouristAttraction", name: s.name, description: s.note, geo: { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Destinations", item: `${SITE_URL}/destinations` },
        { "@type": "ListItem", position: 2, name: d.name, item: url },
      ],
    },
  ];
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="on-night bg-night text-white">
        <div className="grid lg:grid-cols-[1fr_1.35fr]">
          <div className="flex flex-col gap-4 px-4 py-10 sm:px-6 lg:justify-end lg:py-14 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
            <Link href="/destinations" className="mb-auto w-fit pb-6 font-semibold text-white/85 underline-offset-4 hover:text-white hover:underline">
              All guides
            </Link>
            <h1 className="text-5xl sm:text-6xl xl:text-7xl">{d.name}</h1>
            <p className="max-w-md text-xl text-white/90">{d.line}</p>
            <ButtonLink href={planHref(d)} size="lg" className="mt-2 self-start">
              Plan {d.name}
            </ButtonLink>
          </div>
          <ViewTransition name={`photo-${d.slug}`} share="morph" default="none">
<figure className="relative h-72 sm:h-96 lg:h-[34rem]">
            <Image src={photo.src} alt={photo.alt} fill priority sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" />
            <figcaption className="absolute right-2 bottom-2 rounded bg-night/80 px-2 py-0.5 text-xs">
              Photo:{" "}
              <a href={photo.page} className="hover:underline">
                {photo.artist}
              </a>
              ,{" "}
              {photo.licenseUrl ? (
                <a href={photo.licenseUrl} className="hover:underline">
                  {photo.license}
                </a>
              ) : (
                photo.license
              )}
            </figcaption>
          </figure>
</ViewTransition>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col gap-20 px-4 py-16 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
          <p className="max-w-[60ch] text-xl leading-relaxed">{d.intro}</p>
          <section aria-labelledby="when" className="flex flex-col gap-4">
            <h2 id="when" className="text-3xl">
              When to go
            </h2>
            <ol className="grid grid-cols-6 gap-1 text-center text-sm font-semibold sm:grid-cols-12">
              {MONTH_NAMES.map((m, i) => {
                const good = d.months.includes(i + 1);
                return (
                  <li key={m} className={cx("rounded-md py-2", good ? "bg-marigold text-ink" : "bg-paper-deep text-ink-soft")}>
                    {m}
                    {good && <span className="sr-only"> (good)</span>}
                  </li>
                );
              })}
            </ol>
            <p className="text-ink-soft">{d.season}</p>
            <p>
              <strong>
                Allow {d.days[0]} to {d.days[1]} days
              </strong>{" "}
              for a first trip.
            </p>
          </section>
        </div>

        <section aria-labelledby="stops" className="flex flex-col gap-6">
          <h2 id="stops" className="text-4xl sm:text-5xl">
            Where to spend the hours
          </h2>
          <GuideStops stops={d.stops} name={d.name} />
        </section>

        <dl className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          {[
            ["What to eat", d.eat],
            ["Getting around", d.around],
            ["Good to know", d.know],
          ].map(([title, body]) => (
            <div key={title} className="border-t-4 border-ink pt-4">
              <dt className="font-display text-2xl">{title}</dt>
              <dd className="mt-2 text-ink-soft">{body}</dd>
            </div>
          ))}
        </dl>

        <section className="flex flex-col items-start gap-5 rounded-[var(--radius-card)] bg-marigold p-8 sm:p-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl sm:text-4xl">Turn this into your own days</h2>
            <p className="mt-2 max-w-xl">Give your dates, company and budget. You get a day-by-day plan for {d.name} with every place checked on the map.</p>
          </div>
          <ButtonLink href={planHref(d)} size="lg" variant="accent">
            Plan {d.name}
          </ButtonLink>
        </section>

        <section aria-labelledby="near" className="flex flex-col gap-6">
          <h2 id="near" className="text-3xl">
            More guides
          </h2>
          <ul className="grid gap-5 sm:grid-cols-3">
            {near.map((n) => (
              <li key={n.slug}>
                <Link href={`/destinations/${n.slug}`} className="group flex flex-col gap-2">
                  <ViewTransition name={`photo-${n.slug}`} share="morph" default="none">
<span className="relative block aspect-[3/2] overflow-hidden rounded-[var(--radius-card)]">
                    <Image src={photoOf(n).src} alt="" fill sizes="(min-width: 640px) 33vw, 100vw" className="object-cover" />
                  </span>
</ViewTransition>
                  <span className="font-display text-xl underline-offset-4 group-hover:underline">{n.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
