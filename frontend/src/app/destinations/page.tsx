import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { GuidesEarth } from "@/components/GuideMaps";
import { DESTINATIONS, photoOf } from "@/lib/destinations";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Destination guides: when to go, what to see, what to eat",
  description: `Short, practical guides to ${DESTINATIONS.length} places from Jaipur and Goa to Kyoto and Cusco: the best months, how many days you need, and the stops worth your time.`,
  alternates: { canonical: "/destinations" },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: DESTINATIONS.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.name, url: `${SITE_URL}/destinations/${d.slug}` })),
};

export default function Destinations() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <section className="on-night bg-night text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-x-8 px-4 pt-12 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:pt-0">
          <div className="flex flex-col gap-4">
            <h1 className="text-5xl sm:text-6xl">Destination guides</h1>
            <p className="max-w-md text-lg text-white/85">When to go, how long to stay and where to spend the hours. Turn the globe and choose a marker, or start from the list.</p>
          </div>
          <GuidesEarth className="-mx-4 h-[24rem] sm:mx-0 lg:h-[34rem]" />
        </div>
      </section>
      <ul className="mx-auto grid max-w-7xl gap-x-5 gap-y-10 px-4 py-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-6">
        {DESTINATIONS.map((d, i) => {
          const photo = photoOf(d);
          return (
            <li key={d.slug} className={i < 2 ? "lg:col-span-3" : "lg:col-span-2"}>
              <Link href={`/destinations/${d.slug}`} className="group flex flex-col gap-3">
                <ViewTransition name={`photo-${d.slug}`} share="morph" default="none">
<span className="relative block aspect-[3/2] overflow-hidden rounded-[var(--radius-card)]">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    loading={i < 3 ? "eager" : "lazy"}
                    sizes="(min-width: 1024px) 50vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
                  />
                </span>
</ViewTransition>
                <span>
                  <span className="font-display block text-2xl underline-offset-4 group-hover:underline">{d.name}</span>
                  <span className="text-ink-soft">{d.line}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
