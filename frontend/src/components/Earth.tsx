"use client";

import { useEffect, useRef } from "react";
import { createEarth, project, subsolar, turn, type LngLat, type View } from "@/lib/earth";
import { greatCircle } from "@/lib/geo";
import { cx } from "./ui";

export type EarthPlace = LngLat & { id: string; name: string };

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The live Earth. It turns slowly on its own, follows a drag, and flies to `selected`, drawing a flight arc when
 * there is an `origin`. Each place is a real button, so everything works by keyboard and screen reader too.
 * It draws only while on screen, and only while something moves.
 */
export function Earth({
  places,
  selected,
  origin,
  onSelect,
  start = { lng: 78, lat: 18, zoom: 1 },
  className,
}: {
  places: EarthPlace[];
  selected?: EarthPlace | null;
  origin?: EarthPlace | null;
  onSelect?: (id: string) => void;
  start?: View;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const inkRef = useRef<HTMLCanvasElement>(null);
  const pins = useRef(new Map<string, HTMLButtonElement>());
  const props = useRef({ places, selected, origin });
  const wake = useRef<() => void>(() => {});
  const startRef = useRef(start);

  useEffect(() => {
    const changed = props.current.selected?.id !== selected?.id || props.current.origin?.id !== origin?.id;
    props.current = { places, selected, origin };
    if (changed) box.current?.dispatchEvent(new Event("retarget"));
    wake.current();
  }, [places, selected, origin]);

  useEffect(() => {
    const el = box.current!;
    const ink = inkRef.current!.getContext("2d")!;
    const still = reduced();
    const view: View = { ...startRef.current };
    let target: View | null = null;
    let arcStart = 0;
    let velocity = 0;
    let drag: { x: number; y: number; moved: boolean } | null = null;
    let idleFrom = 0;
    let visible = false;
    let raf = 0;
    let last = 0;
    let width = 0;
    let height = 0;
    let earth: ReturnType<typeof createEarth> = null;
    let labelSizes = new Map<string, number>();

    const kick = () => {
      if (!raf && visible) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    wake.current = kick;

    const retarget = () => {
      const { selected: s, origin: o } = props.current;
      if (!s) {
        target = null;
        return;
      }
      // Frame the whole route: aim between the two ends, and stay further out the longer the flight is.
      const mid = o ? greatCircle([o.lng, o.lat], [s.lng, s.lat], 2)[1] : [s.lng, s.lat];
      const span = o ? Math.acos(Math.min(1, Math.max(-1, project(s, o)[2]))) : 0;
      target = { lng: mid[0], lat: Math.max(-55, Math.min(60, mid[1] - 4)), zoom: o ? Math.max(1, 1.45 - span * 0.5) : 1.25 };
      arcStart = performance.now();
      velocity = 0;
      if (still) {
        Object.assign(view, target);
        target = null;
      }
      kick();
    };

    function frame(now: number) {
      raf = 0;
      if (!inkRef.current) return; // unmounted between two frames
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let moving = false;
      if (target && !drag) {
        const k = 1 - Math.exp(-dt * 3.2);
        const dLng = turn(view.lng, target.lng);
        const dLat = target.lat - view.lat;
        const dZoom = target.zoom - view.zoom;
        view.lng += dLng * k;
        view.lat += dLat * k;
        view.zoom += dZoom * k;
        moving = Math.abs(dLng) + Math.abs(dLat) + Math.abs(dZoom) * 20 > 0.02;
        if (!moving) target = null;
      } else if (!drag && !still) {
        if (Math.abs(velocity) > 0.5) {
          view.lng += velocity * dt;
          velocity *= Math.exp(-dt * 2.4);
          moving = true;
        } else if (!props.current.selected && now > idleFrom && !el.matches(":hover, :focus-within")) {
          view.lng += dt * 1.6; // slow idle turn, west to east
          moving = true;
        }
      }
      const arcMs = still ? Infinity : now - arcStart;
      if (props.current.selected && props.current.origin && !still) moving = true; // the plane keeps flying
      paint(arcMs);
      if ((moving || drag) && visible) raf = requestAnimationFrame(frame);
      else if (!still && !props.current.selected && now <= idleFrom) setTimeout(kick, idleFrom - now + 20);
    }

    function paint(arcMs: number) {
      if (!earth || !width) return;
      const cx = width / 2;
      const cy = height / 2;
      const R = Math.min(width, height) * 0.42 * view.zoom;
      const dpr = Math.min(window.devicePixelRatio || 1, width > 700 ? 1.5 : 2);
      earth.draw({ width, height, cx, cy, radius: R, dpr, view, sun: subsolar(new Date()) });

      const c = inkRef.current!;
      if (c.width !== Math.round(width * dpr) || c.height !== Math.round(height * dpr)) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
      }
      ink.setTransform(dpr, 0, 0, dpr, 0, 0);
      ink.clearRect(0, 0, width, height);
      const { places: ps, selected: s, origin: o } = props.current;

      if (s && o && s.id !== o.id) {
        const pts = greatCircle([o.lng, o.lat], [s.lng, s.lat], 72);
        const span = Math.acos(Math.min(1, Math.max(-1, project(s, o)[2])));
        const lift = Math.min(0.3, 0.07 + span * 0.2);
        const at = pts.map(([lng, lat], i) => {
          const [x, y, z] = project({ lng, lat }, view);
          const h = 1 + Math.sin((Math.PI * i) / (pts.length - 1)) * lift;
          return { x: cx + x * h * R, y: cy - y * h * R, seen: z > 0 || Math.hypot(x, y) * h > 1 };
        });
        const grown = arcMs === Infinity ? 1 : 1 - Math.pow(1 - Math.min(1, Math.max(0, arcMs - 250) / 1500), 3);
        const end = Math.floor(grown * (at.length - 1));
        const stroke = (to: number, color: string, w: number) => {
          ink.beginPath();
          for (let i = 1; i <= to; i++) {
            if (!at[i].seen || !at[i - 1].seen) continue;
            ink.moveTo(at[i - 1].x, at[i - 1].y);
            ink.lineTo(at[i].x, at[i].y);
          }
          ink.strokeStyle = color;
          ink.lineWidth = w;
          ink.lineCap = "round";
          ink.stroke();
        };
        stroke(end, "rgb(255 184 28 / 0.25)", 8);
        stroke(end, "#ffb81c", 2.5);
        if (grown === 1 && arcMs !== Infinity) {
          const t = ((arcMs / 4200) % 1) * (at.length - 2);
          const i = Math.floor(t);
          const a = at[i];
          const b = at[i + 1];
          if (a.seen && b.seen) {
            ink.save();
            ink.translate(a.x + (b.x - a.x) * (t - i), a.y + (b.y - a.y) * (t - i));
            ink.rotate(Math.atan2(b.y - a.y, b.x - a.x));
            ink.fillStyle = "#fff";
            ink.beginPath(); // a small plane, nose to the right
            for (const [px, py] of [[9, 0], [2, 1.8], [-2, 8], [-4.5, 8], [-2.5, 1.8], [-6.5, 1.5], [-8.5, 4], [-10, 4], [-9, 0], [-10, -4], [-8.5, -4], [-6.5, -1.5], [-2.5, -1.8], [-4.5, -8], [-2, -8], [2, -1.8]])
              ink.lineTo(px, py);
            ink.fill();
            ink.restore();
          }
        }
      }

      // Pins: hide those on the far side, and any label that would cover a more important one.
      const taken: [number, number, number, number][] = [];
      const dots = ps.map((p) => ({ id: p.id, at: project(p, view) })).filter((d) => d.at[2] > 0.12);
      const order = [...ps].sort((a, b) => rank(b.id) - rank(a.id));
      function rank(id: string) {
        return id === s?.id ? 2 : id === o?.id ? 1 : 0;
      }
      for (const p of order) {
        const el = pins.current.get(p.id);
        if (!el) continue;
        const [x, y, z] = project(p, view);
        const seen = z > 0.12;
        const px = cx + x * R;
        const py = cy - y * R;
        const w = labelSizes.get(p.id) ?? 80;
        const box: [number, number, number, number] = [px - 14, py - 15, px + w + 14, py + 15];
        const overDot = dots.some(({ id, at }) => {
          const dx = cx + at[0] * R - px;
          return id !== p.id && dx > 8 && dx < w + 20 && Math.abs(cy - at[1] * R - py) < 18;
        });
        const clash = (overDot && !rank(p.id)) || taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]);
        el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
        el.dataset.seen = String(seen);
        el.dataset.label = String(seen && !clash);
        if (seen && !clash) taken.push(box);
      }
    }

    const measure = () => {
      width = el.clientWidth;
      height = el.clientHeight;
      labelSizes = new Map([...pins.current].map(([id, b]) => [id, (b.lastElementChild as HTMLElement).offsetWidth]));
      kick();
    };
    const ro = new ResizeObserver(measure);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) return;
      // Set up on first sight, after the page has painted, so the globe never delays the text.
      earth ??= createEarth(glRef.current!, el.clientWidth > 700, () => {
        el.dataset.ready = "true";
        kick();
      });
      if (!earth) el.dataset.ready = "none";
      kick();
    });
    ro.observe(el);
    io.observe(el);

    const down = (e: PointerEvent) => {
      if (e.button) return;
      drag = { x: e.clientX, y: e.clientY, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      if (!drag.moved) el.setPointerCapture(e.pointerId); // only once it is a drag, so pins still get their clicks
      const deg = 57.3 / (Math.min(width, height) * 0.42 * view.zoom);
      view.lng -= dx * deg;
      view.lat = Math.max(-60, Math.min(70, view.lat + dy * deg));
      velocity = velocity * 0.6 - dx * deg * 60 * 0.4;
      target = null;
      drag = { x: e.clientX, y: e.clientY, moved: true };
      kick();
    };
    const up = () => {
      if (!drag) return;
      if (still) velocity = 0;
      drag = null;
      idleFrom = performance.now() + 2500;
      kick();
    };
    el.addEventListener("pointerleave", kick);
    el.addEventListener("focusout", kick);
    el.addEventListener("retarget", retarget);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    document.fonts?.ready.then(measure);
    if (props.current.selected) retarget();
    return () => {
      cancelAnimationFrame(raf);
      visible = false;
      ro.disconnect();
      io.disconnect();
      earth?.dispose();
      el.removeEventListener("pointerleave", kick);
      el.removeEventListener("focusout", kick);
      el.removeEventListener("retarget", retarget);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div ref={box} className={cx("earth", className)} role="group" aria-label="Globe of destinations">
      <canvas ref={glRef} aria-hidden="true" />
      <canvas ref={inkRef} aria-hidden="true" />
      {places.map((p) => (
        <button
          key={p.id}
          ref={(b) => {
            if (b) pins.current.set(p.id, b);
            else pins.current.delete(p.id);
          }}
          type="button"
          className="earth-pin"
          data-kind={p.id === selected?.id ? "to" : p.id === origin?.id ? "from" : undefined}
          aria-pressed={p.id === selected?.id}
          onClick={() => onSelect?.(p.id)}
        >
          <span className="earth-dot" />
          <span className="earth-name">{p.name}</span>
        </button>
      ))}
    </div>
  );
}
