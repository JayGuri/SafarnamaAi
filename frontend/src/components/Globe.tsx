"use client";

import type { LngLatBoundsLike, Map as MapLibreMap, Marker, Popup } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import { bounds, greatCircle } from "@/lib/geo";
import { mapStyle } from "@/lib/map-style";
import { Button, cx, Spinner } from "./ui";

export type GlobePoint = { lng: number; lat: number; title: string; detail?: string; image?: string | null; href?: string; stay?: boolean };
export type GlobeStop = GlobePoint & { id: string; n: string; color: string };
export type GlobeRoute = { color: string; path: [number, number][] };
export type GlobeScene = {
  origin: GlobePoint | null;
  destination: GlobePoint | null;
  stops: GlobeStop[];
  routes: GlobeRoute[];
  pins: GlobePoint[];
};
const EMPTY_SCENE: GlobeScene = { origin: null, destination: null, stops: [], routes: [], pins: [] };

type GL = typeof import("maplibre-gl");
type Status = "loading" | "ready" | "none" | "error";

const line = (color: string, path: [number, number][]) =>
  ({ type: "Feature", properties: { color }, geometry: { type: "LineString", coordinates: path } }) as const;

/**
 * One map from orbit to street level (MapLibre): a satellite globe far out, streets and buildings close in.
 * It flies to whatever the scene holds. Every marker is a button, so it works by keyboard. `focus` opens a stop;
 * `onSelect` reports a chosen one; `onOpen` adds "See in plan" to its card.
 */
export function Globe({
  scene = EMPTY_SCENE,
  label,
  className,
  focus = null,
  onSelect,
  onOpen,
  world = false,
  coveredBelow = 0,
}: {
  scene?: GlobeScene;
  label: string;
  className?: string;
  focus?: string | null;
  onSelect?: (stopId: string) => void;
  onOpen?: (stopId: string) => void;
  /** Pins are whole trips around the world: stay far enough out to see the globe. */
  world?: boolean;
  /** Pixels at the foot hidden behind a panel on wide screens; the route is framed above them. */
  coveredBelow?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const live = useRef<{ gl: GL; map: MapLibreMap; popup: Popup | null } | null>(null);
  const calls = useRef({ onSelect, onOpen });
  const framed = useRef(false);
  const [status, setStatus] = useState<Status>("loading");
  const key = JSON.stringify(scene);
  // Road shapes arrive after the stops; only new places move the camera.
  const cameraKey = JSON.stringify([scene.origin, scene.destination, scene.stops.map((s) => s.id), scene.pins.length]);

  useEffect(() => {
    calls.current = { onSelect, onOpen };
  });

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect(); // the map library loads only once the map is on screen
      import("maplibre-gl")
        .then((gl) => {
          if (cancelled || !box.current) return;
          if (!document.createElement("canvas").getContext("webgl2")) return setStatus("none");
          gl.setWorkerUrl(`${location.origin}/maplibre/worker.mjs`);
          map = new gl.Map({
            container: box.current,
            style: mapStyle(location.origin),
            center: [78, 18],
            zoom: Math.max(0.4, Math.log2(box.current.clientHeight / 190)),
            maxPitch: 60,
            attributionControl: { compact: true },
            // On touch screens one finger scrolls the page and two move the map.
            cooperativeGestures: matchMedia("(pointer: coarse)").matches,
          });
          map.addControl(new gl.NavigationControl({ visualizePitch: true }), "top-right");
          live.current = { gl, map, popup: null };
          map.once("style.load", () => { // not "load": that waits for every tile, so a slow tile host would hide the globe
            if (cancelled || !map) return;
            map.addSource("trip", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
            const layout = { "line-cap": "round", "line-join": "round" } as const;
            map.addLayer({ id: "trip-casing", type: "line", source: "trip", layout, paint: { "line-color": "#ffffff", "line-width": 7, "line-opacity": 0.9 } }, "water-name");
            map.addLayer({ id: "trip-line", type: "line", source: "trip", layout, paint: { "line-color": ["get", "color"], "line-width": 4 } }, "water-name");
            setStatus("ready");
          });
        })
        .catch(() => !cancelled && setStatus("error"));
    });
    io.observe(box.current!);
    return () => {
      cancelled = true;
      io.disconnect();
      live.current = null;
      map?.remove();
    };
  }, []);

  // Draw the scene.
  useEffect(() => {
    if (status !== "ready" || !live.current) return;
    const { gl, map } = live.current;
    const s = JSON.parse(key) as GlobeScene;
    const { origin: o, destination: d } = s;
    const arc = o && d ? [line("#c9175d", greatCircle([o.lng, o.lat], [d.lng, d.lat]))] : [];
    (map.getSource("trip") as import("maplibre-gl").GeoJSONSource).setData({ type: "FeatureCollection", features: [...arc, ...s.routes.map((r) => line(r.color, r.path))] });

    const markers: Marker[] = [];
    const add = (p: GlobePoint, kind: string, text: string, color?: string, id?: string) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "map-pin";
      el.dataset.kind = kind;
      if (id) el.dataset.stop = id;
      if (color) el.style.setProperty("--pin", color);
      el.textContent = text;
      const name = p.detail ? `${p.title}, ${p.detail}` : p.title;
      el.setAttribute("aria-label", kind === "stop" ? `${text}. ${name}` : name);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        openCard(live.current, p, id, calls.current.onOpen);
        if (id) calls.current.onSelect?.(id);
      });
      markers.push(new gl.Marker({ element: el, opacityWhenCovered: "0" }).setLngLat([p.lng, p.lat]).addTo(map));
    };
    if (o) add(o, "end", o.title);
    // Close in, the numbered stops say more than a label over the middle of the city.
    if (d && !s.stops.length) add(d, "end", d.title);
    s.pins.forEach((p) => add(p, p.stay ? "stay" : "note", ""));
    s.stops.forEach((p) => add(p, "stop", p.n, p.color, p.id));
    return () => markers.forEach((m) => m.remove());
  }, [status, key]);

  // Fly to it.
  useEffect(() => {
    if (status !== "ready" || !live.current) return;
    live.current.popup?.remove();
    // Street-level trips open from the region, not from space: flying the whole way skips past every tile it asks for.
    const s = JSON.parse(key) as GlobeScene;
    const b = !world && !framed.current && bounds([...s.stops, ...s.pins].map((p): [number, number] => [p.lng, p.lat]));
    if (b) {
      live.current.map.fitBounds(b as LngLatBoundsLike, { maxZoom: 15, animate: false });
      live.current.map.setZoom(live.current.map.getZoom() - 2.5);
    }
    framed.current = true;
    frame(live.current.map, JSON.parse(key) as GlobeScene, world, coveredBelow);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` also changes when only road shapes arrive
  }, [status, cameraKey]);

  useEffect(() => {
    if (status !== "ready" || !live.current) return;
    for (const el of box.current!.querySelectorAll<HTMLElement>(".map-pin")) el.toggleAttribute("data-on", el.dataset.stop === focus && !!focus);
    const stop = focus && (JSON.parse(key) as GlobeScene).stops.find((s) => s.id === focus);
    if (stop) openCard(live.current, stop, stop.id, calls.current.onOpen);
  }, [status, key, focus]);

  const empty = !scene.origin && !scene.destination && !scene.stops.length && !scene.pins.length;
  return (
    <div role="region" aria-label={label} className={cx("relative isolate overflow-hidden rounded-[var(--radius-card)] bg-night", className)}>
      <div ref={box} className={cx("map absolute! inset-0 transition-opacity duration-500", status === "ready" ? "opacity-100" : "opacity-0")} />
      {status === "loading" && (
        <p role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-white/80">
          <Spinner /> Loading the map
        </p>
      )}
      {(status === "none" || status === "error") && (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 p-8 text-center text-white">
          <p>{status === "none" ? "This browser can't draw the map (it needs WebGL 2). Everything on it is also in the list." : "The map didn't load. The rest of the page still works."}</p>
          {/* A whole reload: after an update to the site, an open tab asks for map code that no longer exists. */}
          {status === "error" && <Button size="sm" variant="accent" onClick={() => location.reload()}>Reload the page</Button>}
        </div>
      )}
      {status === "ready" && !empty && (
        <Button size="sm" variant="secondary" className="absolute top-2.5 left-2.5 shadow-lift" onClick={() => live.current && frame(live.current.map, scene, world, coveredBelow)}>
          Show all
        </Button>
      )}
    </div>
  );
}

/** Moves the camera to fit the stops, or the whole route when there are none yet. */
function frame(map: MapLibreMap, s: GlobeScene, world: boolean, coveredBelow = 0) {
  const covered = coveredBelow && matchMedia("(min-width: 1024px)").matches ? coveredBelow : 0;
  const { origin: o, destination: d } = s;
  const near = [...s.stops, ...s.pins].map((p): [number, number] => [p.lng, p.lat]);
  const all = near.length ? near : o && d ? greatCircle([o.lng, o.lat], [d.lng, d.lat], 16) : [];
  const b = bounds(all);
  const only = d ?? o;
  // MapLibre skips the flight by itself for people who prefer reduced motion.
  if (b) map.fitBounds(b as LngLatBoundsLike, { padding: { top: 70, bottom: 64 + covered, left: 50, right: 60 }, maxZoom: world ? 3 : near.length ? 15 : 6, pitch: near.length && !world ? 40 : 0, bearing: 0, duration: 2600 });
  else if (only) map.flyTo({ center: [only.lng, only.lat], zoom: 3.4, pitch: 0, bearing: 0, duration: 2000 });
}

/** The card above a marker. Built from text nodes, so model or user text can never become markup. */
function openCard(l: { gl: GL; map: MapLibreMap; popup: Popup | null } | null, p: GlobePoint, id?: string, onOpen?: (id: string) => void) {
  if (!l) return;
  l.popup?.remove();
  const el = document.createElement("div");
  if (p.image) {
    const img = document.createElement("img");
    img.crossOrigin = "anonymous"; // no Wikimedia tracking cookie
    img.src = p.image;
    img.alt = "";
    el.append(img);
  }
  const text = (tag: string, value: string) => {
    const n = document.createElement(tag);
    n.textContent = value;
    el.append(n);
    return n;
  };
  text("strong", p.title);
  if (p.detail) text("span", p.detail);
  if (p.href) (text("a", "Open") as HTMLAnchorElement).href = p.href;
  if (id && onOpen) {
    const b = text("button", "See in plan") as HTMLButtonElement;
    b.type = "button";
    b.addEventListener("click", () => onOpen(id));
  }
  l.popup = new l.gl.Popup({ offset: 20, maxWidth: "240px", className: "map-card", focusAfterOpen: false }).setLngLat([p.lng, p.lat]).setDOMContent(el).addTo(l.map);
  l.map.easeTo({ center: [p.lng, p.lat], zoom: Math.max(l.map.getZoom(), id ? 14.5 : 0), offset: [0, p.image ? 90 : 40], duration: 900 });
}
