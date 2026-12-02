import type { RouteProfile } from "@/lib/map-route";

// The parts of the place map (src/components/PlaceMap.tsx) that don't need
// React: the layers, the pins and popups, and the names of the map's own
// layers. Moved out in the code review of 2026-11-23, so PlaceMap.tsx keeps
// to the map's behaviour.

// What the map shows (3D maps round): "city" is the tilted 3D city view
// (ticket 178), "terrain" the mountains' and parks' 3D satellite view
// (ticket 179).
export type MapMode = "terrain" | "city";

// Destinations only; every accommodation is "city". So is any category the
// team adds in /admin.
export function mapModeFor(category: string): MapMode {
  return category === "mountain" || category === "nature" ? "terrain" : "city";
}

// Mapbox's Standard styles: lit by the time of day, with named slots for
// our own layers.
export const STYLES = {
  satellite: "mapbox://styles/mapbox/standard-satellite",
  streets: "mapbox://styles/mapbox/standard",
} as const;
export type StyleId = keyof typeof STYLES;
// The layer each view starts on. Streets is also what both fall back to
// when Mapbox refuses satellite tiles.
export const FIRST_STYLE: Record<MapMode, StyleId> = { terrain: "satellite", city: "streets" };
export const STYLE_LABELS: Record<StyleId, string> = { satellite: "Satellite", streets: "Streets" };

export const PIN_COLOR: Record<"main" | "you", string> = {
  // The place the traveler is going to: sunset coral (ticket 178; it was
  // dark teal green).
  main: "#FF6F59",
  // The traveler: blue (blue-600), the same blue as the route line.
  you: "#2563eb",
};

// Where each view's camera ends up, and what Reset view returns to. A phone
// starts less tilted: on a narrow, tall map a steep tilt is mostly sky.
export function openingCamera(mode: MapMode) {
  const phone = window.matchMedia("(max-width: 639px)").matches;
  return mode === "terrain"
    ? { zoom: 13, pitch: phone ? 55 : 70, bearing: 30 }
    : { zoom: 16.5, pitch: phone ? 45 : 60, bearing: -20 };
}

// How far the map may tilt in 3D (Mapbox's own limit).
export const MAX_PITCH = 85;
// Tilted by less than this (degrees) counts as looking straight down: 2D.
export const FLAT_PITCH = 1;

// On a phone the buttons down the right cover part of a narrow map. This
// much room is kept free there, so the place's pin, and its popup, sit in
// the middle of what is left (ticket 180).
export const BUTTONS_WIDTH = 64;
export const isNarrow = (mapWidth: number) => mapWidth < 480;
export const popupWidth = (mapWidth: number) => (isNarrow(mapWidth) ? Math.min(230, mapWidth - BUTTONS_WIDTH - 56) : 230);

// The terrain view's short camera move (ticket 179): it starts here, a
// little further out and turned aside, and ends at openingCamera.
export const INTRO_MS = 3500;
export function introCamera() {
  const end = openingCamera("terrain");
  return { zoom: end.zoom - 0.8, pitch: end.pitch - 15, bearing: end.bearing - 60 };
}

// Mapbox's heights, for the 3D terrain. Standard has its own, but flattens
// it at the zoom our maps open on.
export const DEM_SOURCE = "lakat-dem";
export const DEM_URL = "mapbox://mapbox.mapbox-terrain-dem-v1";
// How much taller than real life the hills are drawn.
export const EXAGGERATION: Record<MapMode, number> = { terrain: 1.5, city: 1 };

// The terrain view's height line (ticket 183): how often it may change.
// Mapbox's heights are only good to some metres, so it is rounded to 10
// ("About 560 m"); the sea can be a little under zero in Mapbox's data.
export const HEIGHT_EVERY_MS = 100;
export const roundHeight = (metres: number) => Math.max(0, Math.round(metres / 10)) * 10;
export const aboutHeight = (rounded: number) => `${rounded.toLocaleString("en-US")} m`;

// How long the map may take to start before the address card shows instead
// (code review 2026-11-30).
export const START_LIMIT_MS = 20_000;

// Dark glass behind the map's own panels and buttons: the Streets layer is
// almost white, and at 60% the labels were too faint to read (ticket 178).
export const mapPanel = "bg-teal-950/85";

// The teardrop pin from the design, as a real button so it can be reached
// with the Tab key; Mapbox opens its popup on click.
export function pinElement(kind: "main" | "you", label: string) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.style.cssText = "padding:0;border:0;background:none;cursor:pointer;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))";
  button.innerHTML = `<svg width="44" height="55" viewBox="0 0 32 40" aria-hidden="true"><path d="M16 1C7.7 1 1 7.6 1 15.6 1 26.8 16 39 16 39s15-12.2 15-23.4C31 7.6 24.3 1 16 1Z" fill="${PIN_COLOR[kind]}" stroke="#ffffff" stroke-width="2"/><circle cx="16" cy="15.5" r="5.5" fill="#ffffff"/></svg>`;
  return button;
}

// The popup's contents: kind, name, a line under it, and one link.
export function popupContent(kindLabel: string, title: string, sub: string, link: { label: string; href: string }, width: number) {
  const root = document.createElement("div");
  root.style.cssText = `width:${width}px;font-family:var(--font-inter),system-ui,sans-serif`;
  const kind = document.createElement("p");
  kind.className = "font-mono-label";
  kind.style.cssText = "margin:0;font-size:10px;color:rgba(255,255,255,.8)";
  kind.textContent = kindLabel;
  const name = document.createElement("p");
  name.style.cssText = "margin:4px 28px 0 0;font-family:var(--font-fraunces),serif;font-size:20px;font-weight:500;line-height:1.15";
  name.textContent = title;
  root.append(kind, name);
  if (sub) {
    const line = document.createElement("p");
    line.style.cssText = "margin:6px 0 0;font-size:13px;line-height:1.45;color:rgba(255,255,255,.88)";
    line.textContent = sub;
    root.append(line);
  }
  const a = document.createElement("a");
  a.href = link.href;
  a.textContent = link.label;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.style.cssText =
    "margin-top:12px;display:flex;align-items:center;justify-content:center;height:44px;border-radius:999px;background:var(--accent);color:var(--accent-foreground);font-size:14px;font-weight:600;text-decoration:none";
  root.append(a);
  return root;
}

export const ROUTE_SOURCE = "lakat-route";
export const ROUTE_LAYERS = ["lakat-route-casing", "lakat-route-line"] as const;
export const TRAFFIC_SOURCE = "lakat-traffic";
export const TRAFFIC_LAYER = "lakat-traffic-line";

// What the route preview is doing.
export type RouteState =
  | { status: "idle" }
  | { status: "locating"; profile: RouteProfile }
  // retrying: the place moved, and the way to its new position is asked for.
  | { status: "loading"; profile: RouteProfile; retrying: boolean }
  | { status: "shown"; profile: RouteProfile; distance: number; duration: number }
  | { status: "arrived" }
  | { status: "error"; message: string };

export function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
