// MapLibre parses tiles in a web worker that must be served as a plain file: copy it into public/.
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public/maplibre", { recursive: true });
copyFileSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/maplibre/worker.mjs");
