import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  // Shared plans (/s/…) carry noindex themselves; blocking them here would hide that, and break link previews.
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/account", "/trips"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
