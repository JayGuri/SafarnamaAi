import Link from "next/link";
import { DESTINATIONS } from "@/lib/destinations";
import { Wordmark } from "./Header";

const SITE = [
  ["/plan", "Plan a trip"],
  ["/destinations", "Destinations"],
  ["/community", "Group trips"],
  ["/about", "About"],
];

const Ext = ({ href, children }: { href: string; children: string }) => (
  <a className="underline decoration-white/40 underline-offset-4 hover:decoration-white" href={href}>
    {children}
  </a>
);

export function Footer() {
  return (
    <footer className="no-print on-night bg-night text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_2fr_1fr]">
        <div className="flex flex-col gap-3">
          <Wordmark />
          <p className="max-w-xs text-white/80">A free trip planner that checks its own work on the map.</p>
        </div>
        <nav aria-label="Destination guides">
          <h2 className="mb-3 text-lg">Destination guides</h2>
          <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3">
            {DESTINATIONS.map((d) => (
              <li key={d.slug}>
                <Link className="block py-1 text-white/85 underline-offset-4 hover:text-white hover:underline" href={`/destinations/${d.slug}`}>
                  {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Footer">
          <h2 className="mb-3 text-lg">Safarnama</h2>
          <ul>
            {SITE.map(([href, label]) => (
              <li key={href}>
                <Link className="block py-1 text-white/85 underline-offset-4 hover:text-white hover:underline" href={href}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="mx-auto max-w-7xl border-t border-white/20 px-4 py-6 text-sm text-white/80 sm:px-6">
        Map data © <Ext href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</Ext> and <Ext href="https://www.geonames.org">GeoNames</Ext>, tiles by{" "}
        <Ext href="https://openfreemap.org">OpenFreeMap</Ext>, driving routes by{" "}
        <Ext href="https://project-osrm.org">OSRM</Ext>. Globe imagery by <Ext href="https://visibleearth.nasa.gov">NASA</Ext>. Weather by{" "}
        <Ext href="https://open-meteo.com">Open-Meteo</Ext>. Guides and photos from <Ext href="https://en.wikivoyage.org">Wikivoyage</Ext> and{" "}
        <Ext href="https://commons.wikimedia.org">Wikimedia Commons</Ext>.
      </p>
    </footer>
  );
}
