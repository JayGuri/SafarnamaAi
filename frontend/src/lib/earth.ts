// A WebGL2 Earth drawn in one fragment shader: no 3D library, about 8 KB. Day and night follow the sun's real
// position. Textures are NASA Blue Marble and Black Marble (public domain), served from /public/earth.

export type LngLat = { lng: number; lat: number };
export type View = LngLat & { zoom: number };
type Vec3 = [number, number, number];
const RAD = Math.PI / 180;

/** Where a place sits for a viewer looking straight down at `view`: x right, y up, z towards the viewer (z < 0 is the far side). */
export function project(p: LngLat, view: LngLat): Vec3 {
  const d = (p.lng - view.lng) * RAD;
  const f = p.lat * RAD;
  const f0 = view.lat * RAD;
  const c = Math.cos(f) * Math.cos(d);
  return [Math.cos(f) * Math.sin(d), Math.cos(f0) * Math.sin(f) - Math.sin(f0) * c, Math.sin(f0) * Math.sin(f) + Math.cos(f0) * c];
}

/** The point on Earth with the sun directly overhead (good to about half a degree). */
export function subsolar(now: Date): LngLat {
  const day = (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.UTC(now.getUTCFullYear(), 0, 0)) / 86_400_000;
  const hours = now.getUTCHours() + now.getUTCMinutes() / 60;
  const b = (2 * Math.PI * (day - 81)) / 364;
  const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // minutes
  const lng = -15 * (hours - 12 + equationOfTime / 60);
  return { lat: -23.44 * Math.cos((2 * Math.PI * (day + 10)) / 365), lng: ((lng + 540) % 360) - 180 };
}

/** Signed shortest turn from one longitude to another, so the globe never spins the long way round. */
export const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

const VERT = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uCenter; uniform float uRadius, uLng, uLat, uDay, uNight; uniform vec3 uSun; uniform sampler2D uDayTex, uNightTex;
out vec4 o;
const float PI = 3.141592653589793;
void main(){
  vec2 p = (gl_FragCoord.xy - uCenter) / uRadius;
  float r = length(p);
  // Air glow outside the disc, strongest on the sunlit limb.
  vec3 limb = vec3(p / max(r, 1e-4), 0.0);
  float lit = smoothstep(-0.5, 0.7, dot(limb, uSun));
  float h = max(r - 1.0, 0.0);
  float halo = (exp(-h * 26.0) * 0.75 + exp(-h * 7.0) * 0.22) * (0.16 + 0.84 * lit) * smoothstep(0.30, 0.0, h);
  vec4 sky = vec4(vec3(0.36, 0.62, 1.0) * halo, halo * 0.85);
  float edge = 1.0 - smoothstep(1.0 - 1.5 / uRadius, 1.0, r);
  if (edge <= 0.0) { o = sky; return; }
  vec3 n = vec3(p, sqrt(max(1.0 - r * r, 0.0)));
  float gy = n.y * cos(uLat) + n.z * sin(uLat);
  float gz = n.z * cos(uLat) - n.y * sin(uLat);
  vec2 uv = vec2((atan(n.x, gz) + uLng) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(gy, -1.0, 1.0)) / PI);
  // The date line jumps from 1 to 0; unwrap the derivative there or it shows as a seam.
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= round(dx.x); dy.x -= round(dy.x);
  vec3 day = pow(textureGrad(uDayTex, uv, dx, dy).rgb, vec3(2.2)) * uDay;
  vec3 lights = pow(textureGrad(uNightTex, uv, dx, dy).rgb, vec3(2.2)) * uNight;
  float sun = dot(n, uSun);
  float d = smoothstep(-0.10, 0.22, sun);
  float water = smoothstep(0.42, 0.56, day.b / max(day.r + day.g + day.b, 1e-4)) * step(0.5, uDay);
  day = mix(day, vec3(0.010, 0.060, 0.170) + day * vec3(0.35, 0.60, 0.65), water); // even out the sea-floor shading
  float glint = pow(max(dot(reflect(-uSun, n), vec3(0.0, 0.0, 1.0)), 0.0), 38.0) * water * 0.18;
  vec3 dayC = day * (0.35 + 1.55 * max(sun, 0.0)) + vec3(1.0, 0.86, 0.62) * glint;
  float lum = max(lights.r, max(lights.g, lights.b));
  // Moonlight, brighter than life: it is evening in India when most people open this, and the land must still read.
  float moon = 0.55 + 0.45 * n.z;
  vec3 land = mix(vec3(dot(day, vec3(0.30, 0.55, 0.15))), day, 0.35); // moonlight washes out colour
  float city = pow(smoothstep(0.045, 0.40, lum), 0.70) * (1.0 - water); // the photo's faint sea noise is not light
  vec3 nightC = vec3(0.004, 0.012, 0.045) + land * mix(vec3(0.17, 0.27, 0.56), vec3(0.20, 0.30, 0.50), water) * moon + vec3(1.0, 0.70, 0.30) * city * 3.4;
  vec3 c = mix(nightC, dayC, d);
  c += vec3(0.95, 0.38, 0.16) * exp(-pow((sun - 0.03) / 0.075, 2.0)) * 0.055; // dusk line
  float rim = pow(1.0 - n.z, 3.2);
  c = mix(c, vec3(0.30, 0.58, 1.0), rim * (0.05 + 0.75 * smoothstep(-0.25, 0.5, sun)));
  c = c * 1.25; c = c / (1.0 + c * 0.22);
  c = pow(c, vec3(1.0 / 2.2));
  o = mix(sky, vec4(c, 1.0), edge);
}`;

export type EarthRenderer = {
  draw(o: { width: number; height: number; cx: number; cy: number; radius: number; dpr: number; view: LngLat; sun: LngLat }): void;
  dispose(): void;
};

/** Null when WebGL2 isn't available. `onReady` runs each time a texture arrives, so the caller can redraw. */
export function createEarth(canvas: HTMLCanvasElement, hires: boolean, onReady: () => void): EarthRenderer | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("Earth shader:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const u = (n: string) => gl.getUniformLocation(program, n);
  const loc = { center: u("uCenter"), radius: u("uRadius"), lng: u("uLng"), lat: u("uLat"), sun: u("uSun"), day: u("uDay"), night: u("uNight") };
  gl.uniform1i(u("uDayTex"), 0);
  gl.uniform1i(u("uNightTex"), 1);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const loaded = [0, 0];
  let disposed = false;
  const size = hires && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 ? "4k" : "2k";
  const textures = ["day", "night"].map((name, i) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    const img = new Image();
    img.src = `/earth/${name}-${size}.webp`;
    img
      .decode()
      .then(() => {
        if (disposed) return;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        loaded[i] = 1;
        onReady();
      })
      .catch(() => {}); // the globe still shows its shape and light without this texture
    return t;
  });
  return {
    draw({ width, height, cx, cy, radius, dpr, view, sun }) {
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(loc.center, cx * dpr, h - cy * dpr);
      gl.uniform1f(loc.radius, radius * dpr);
      gl.uniform1f(loc.lng, view.lng * RAD);
      gl.uniform1f(loc.lat, view.lat * RAD);
      gl.uniform3fv(loc.sun, project(sun, view));
      gl.uniform1f(loc.day, loaded[0]);
      gl.uniform1f(loc.night, loaded[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      disposed = true;
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteProgram(program);
      gl.deleteVertexArray(vao);
    },
  };
}
