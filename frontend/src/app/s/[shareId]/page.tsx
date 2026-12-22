import type { Metadata } from "next";
import { SharedTripView } from "@/components/SharedTripView";
import type { SharedTrip } from "@/lib/api";
import { dateRange } from "@/lib/format";
import { serverGet } from "@/lib/server-api";
import { OG_IMAGE } from "@/lib/site";

type Props = { params: Promise<{ shareId: string }> };
// Never cached: a link the owner has switched off must stop working at once.
const load = (id: string) => serverGet<SharedTrip>(`/shared/${encodeURIComponent(id)}`, 0);

/** The preview a chat app shows for the link. Shared plans stay out of search results: the link is the permission. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const trip = await load((await params).shareId);
  const robots = { index: false, follow: true };
  if (!trip || trip === "missing") return { title: "Shared trip", robots };
  const it = trip.itinerary;
  const last = it.days[it.days.length - 1];
  const description = `${it.days.length}-day plan for ${it.destination.name}, ${dateRange(it.days[0].date, last.date)}. Shared by ${trip.owner_name}.`;
  return { title: trip.title, description, robots, openGraph: { title: trip.title, description, images: [it.cover ? { url: it.cover.url, alt: it.destination.name } : OG_IMAGE] } };
}

export default async function SharedTripPage({ params }: Props) {
  const { shareId } = await params;
  const trip = await load(shareId);
  return <SharedTripView shareId={shareId} initial={trip && trip !== "missing" ? trip : undefined} />;
}
