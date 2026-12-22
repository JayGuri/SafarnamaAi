import type { MetadataRoute } from "next";
import type { ListingPage } from "@/lib/api";
import { DESTINATIONS } from "@/lib/destinations";
import { serverGet } from "@/lib/server-api";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // ponytail: the first page of group trips only; walk the pages when there are more than fit on one.
  const listings = await serverGet<ListingPage>("/community");
  const items = listings && listings !== "missing" ? listings.items : [];
  return ["", "/plan", "/destinations", "/community", "/about", ...DESTINATIONS.map((d) => `/destinations/${d.slug}`), ...items.map((l) => `/community/${l.id}`)].map((path) => ({
    url: `${SITE_URL}${path}`,
  }));
}
