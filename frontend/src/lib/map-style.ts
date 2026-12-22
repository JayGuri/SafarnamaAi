import type { ExpressionSpecification, FilterSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";

// The street map in Safarnama's colours. Data: OpenStreetMap through OpenFreeMap (free, no key), in the
// OpenMapTiles schema. From far out it is a satellite globe: NASA Blue Marble tiles from /public/earth/tiles.

/** A value that changes with zoom: z(zoom, value, zoom, value, …). */
const z = (...stops: (number | string)[]): ExpressionSpecification =>
  ["interpolate", ["linear"], ["zoom"], ...stops] as unknown as ExpressionSpecification;
const cls = (...names: string[]): FilterSpecification => ["match", ["get", "class"], names, true, false];
const NAME: ExpressionSpecification = ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]];
const INK = "#16204a";
const OMT = { source: "osm" } as const;

const road = (id: string, classes: string[], color: string, width: ExpressionSpecification, minzoom: number, casing?: string): LayerSpecification[] => {
  const base = { type: "line", ...OMT, "source-layer": "transportation", filter: cls(...classes), minzoom, layout: { "line-cap": "round", "line-join": "round" } } as const;
  return [
    ...(casing ? [{ ...base, id: `${id}-casing`, paint: { "line-color": casing, "line-width": width, "line-gap-width": 1 } } as LayerSpecification] : []),
    { ...base, id, paint: { "line-color": color, "line-width": width } } as LayerSpecification,
  ];
};

const label = (id: string, layer: string, filter: FilterSpecification, size: ExpressionSpecification, o: { min?: number; max?: number; bold?: boolean; color?: string | ExpressionSpecification; halo?: string | ExpressionSpecification; line?: boolean } = {}): LayerSpecification =>
  ({
    id,
    type: "symbol",
    ...OMT,
    "source-layer": layer,
    filter,
    minzoom: o.min ?? 0,
    maxzoom: o.max ?? 24,
    layout: {
      "text-field": NAME,
      "text-font": [o.bold ? "Noto Sans Bold" : "Noto Sans Regular"],
      "text-size": size,
      "text-max-width": 8,
      ...(o.line ? { "symbol-placement": "line" } : {}),
    },
    paint: { "text-color": o.color ?? "#465078", "text-halo-color": o.halo ?? "#ffffff", "text-halo-width": 1.4 },
  }) as LayerSpecification;

export function mapStyle(origin: string): StyleSpecification {
  // Labels are white over the satellite globe and ink over the street map.
  const overGlobe = z(3.8, "#ffffff", 5, INK);
  const overGlobeHalo = z(3.8, "rgba(13,27,76,0.85)", 5, "#ffffff");
  return {
    version: 8,
    projection: { type: "globe" },
    sky: { "atmosphere-blend": z(0, 0.9, 4, 0.7, 6, 0) },
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      osm: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      earth: { type: "raster", tiles: [`${origin}/earth/tiles/{z}/{x}/{y}.webp`], tileSize: 512, maxzoom: 3, attribution: "NASA Blue Marble" },
    },
    layers: [
      { id: "land", type: "background", paint: { "background-color": "#f2f4fa" } },
      { id: "residential", type: "fill", ...OMT, "source-layer": "landuse", filter: cls("residential"), paint: { "fill-color": "#e8ecf6" } },
      { id: "green", type: "fill", ...OMT, "source-layer": "landcover", filter: cls("wood", "grass"), paint: { "fill-color": "#cfe6cf", "fill-opacity": z(5, 0.5, 12, 0.75) } },
      { id: "sand", type: "fill", ...OMT, "source-layer": "landcover", filter: cls("sand"), paint: { "fill-color": "#f7e7bd" } },
      { id: "ice", type: "fill", ...OMT, "source-layer": "landcover", filter: cls("ice"), paint: { "fill-color": "#ffffff" } },
      { id: "park", type: "fill", ...OMT, "source-layer": "park", paint: { "fill-color": "#c3e2c5", "fill-opacity": 0.6 } },
      { id: "water", type: "fill", ...OMT, "source-layer": "water", paint: { "fill-color": "#a9cdf0" } },
      { id: "river", type: "line", ...OMT, "source-layer": "waterway", paint: { "line-color": "#a9cdf0", "line-width": z(8, 0.6, 16, 5) } },
      ...road("path", ["path"], "#d5b98a", z(14, 0.6, 18, 2.5), 14),
      ...road("rail", ["rail", "transit"], "#c2cae0", z(10, 0.6, 17, 2.5), 10),
      ...road("minor", ["minor", "service", "track"], "#ffffff", z(12, 0.6, 15, 3.5, 18, 14), 12, "#d5dcec"),
      ...road("major", ["primary", "secondary", "tertiary", "trunk"], "#ffffff", z(7, 0.6, 12, 2.2, 15, 7, 18, 20), 7, "#c9d2e8"),
      ...road("motorway", ["motorway"], "#ffd98a", z(5, 0.7, 10, 2.4, 15, 8, 18, 22), 5, "#eab64f"),
      {
        id: "buildings",
        type: "fill-extrusion",
        ...OMT,
        "source-layer": "building",
        minzoom: 14,
        paint: {
          "fill-extrusion-color": "#cfd7ec",
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], 5],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": z(14, 0, 15, 0.75),
        },
      },
      { id: "state-line", type: "line", ...OMT, "source-layer": "boundary", minzoom: 4, filter: ["all", ["==", ["get", "admin_level"], 4], ["!=", ["get", "maritime"], 1]], paint: { "line-color": "#a7b1cf", "line-width": 0.8, "line-dasharray": [3, 2] } },
      { id: "earth", type: "raster", source: "earth", maxzoom: 5.6, paint: { "raster-opacity": z(3.6, 1, 5.4, 0), "raster-fade-duration": 0 } },
      { id: "country-line", type: "line", ...OMT, "source-layer": "boundary", filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1], ["!=", ["get", "disputed"], 1]], paint: { "line-color": z(3.8, "rgba(255,255,255,0.45)", 5, "#7f8bb3"), "line-width": z(1, 0.5, 8, 1.6) } },
      { id: "disputed-line", type: "line", ...OMT, "source-layer": "boundary", filter: ["all", ["==", ["get", "disputed"], 1], ["!=", ["get", "maritime"], 1]], paint: { "line-color": z(3.8, "rgba(255,255,255,0.45)", 5, "#7f8bb3"), "line-width": z(1, 0.5, 8, 1.2), "line-dasharray": [2, 2] } },
      label("water-name", "water_name", true as unknown as FilterSpecification, z(5, 11, 14, 14), { min: 5, color: "#3a6ea5", halo: "#d8e8f8" }),
      label("street-name", "transportation_name", cls("primary", "secondary", "tertiary", "trunk", "minor"), z(13, 10.5, 18, 14), { min: 13.5, line: true }),
      label("district", "place", cls("suburb", "quarter", "neighbourhood"), z(11, 10.5, 16, 14), { min: 12, max: 17 }),
      label("village", "place", cls("village"), z(10, 10.5, 15, 14), { min: 10.5 }),
      label("town", "place", cls("town"), z(7, 11, 14, 17), { min: 7.5 }),
      label("city", "place", ["all", cls("city") as ExpressionSpecification, ["<=", ["get", "rank"], ["step", ["zoom"], 3, 5, 5, 6, 8, 7.5, 30]]] as FilterSpecification, z(4, 11.5, 12, 21), { min: 4, max: 14, bold: true, color: INK }),
      label("country", "place", ["all", cls("country") as ExpressionSpecification, ["<=", ["get", "rank"], ["step", ["zoom"], 1, 2, 2, 3, 3, 4, 9]]] as FilterSpecification, z(1, 11, 6, 17), { min: 1, max: 7, bold: true, color: overGlobe, halo: overGlobeHalo }),
    ],
  };
}
