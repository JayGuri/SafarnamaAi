import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListingView } from "@/components/ListingView";
import type { ListingDetail } from "@/lib/api";
import { dateRange } from "@/lib/format";
import { isResourceId } from "@/lib/resource-id";
import { serverGet } from "@/lib/server-api";
import { OG_IMAGE } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };
const load = async (id: string) => (isResourceId(id) ? serverGet<ListingDetail>(`/community/${id}`) : ("missing" as const));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const l = await load(id);
  if (!l || l === "missing") return { title: "Group trip", robots: { index: false } };
  const description = `${l.days}-day group trip to ${l.destination}, ${dateRange(l.start_date, l.end_date)}. ${l.description}`.slice(0, 158);
  return {
    title: l.title,
    description,
    alternates: { canonical: `/community/${id}` },
    openGraph: { title: l.title, description, images: [l.cover ? { url: l.cover.url, alt: l.destination } : OG_IMAGE] },
  };
}

export default async function ListingPage({ params }: Props) {
  const { id } = await params;
  const l = await load(id);
  if (l === "missing") notFound();
  return <ListingView id={id} initial={l ?? undefined} />;
}
