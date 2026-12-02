"use client";

import { useRef, useState, type RefObject } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { DEM_SOURCE, HEIGHT_EVERY_MS, roundHeight } from "@/components/place-map-parts";
import type { LngLat } from "@/lib/map-route";

// The terrain view's approximate height (ticket 183; moved out of
// PlaceMap.tsx in the code review of 2026-11-30): Mapbox's height for
//   - the point under the mouse, at most ten times a second,
//   - the last tap, or
//   - the centre of the map, marked with a small cross, for a traveler
//     moving the map with the keyboard (code review 2026-11-30).
// The real height, not the taller one drawn, so { exaggerated: false }. It
// is kept rounded, so the map is redrawn only when the number shown changes.

// metres: null for no point yet (or the sky); "loading" while that point's
// terrain is on its way. centre: where the cross goes, when it is for the
// keyboard.
export type HeightReading = { metres: number | "loading" | null; centre: { x: number; y: number } | null };
const NOTHING: HeightReading = { metres: null, centre: null };

// The keys Mapbox moves the map with.
const MAP_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "+", "=", "-", "_"];

type LookingAt = { mouse: { x: number; y: number } } | { tapped: LngLat } | { centre: true };

export function useMapHeight({
  box,
  styleReady,
  threeD,
}: {
  box: RefObject<HTMLDivElement | null>;
  styleReady: RefObject<boolean>;
  threeD: RefObject<boolean>;
}) {
  const [reading, setReading] = useState<HeightReading>(NOTHING);
  // What the line is about. The mouse's place on the map, so it follows when
  // the map moves under it.
  const lookingAt = useRef<LookingAt | null>(null);

  const show = (next: HeightReading) =>
    setReading((now) =>
      now.metres === next.metres && now.centre?.x === next.centre?.x && now.centre?.y === next.centre?.y ? now : next,
    );

  // The place under a point of the map, or null for the sky: there Mapbox
  // answers a far-off place instead, which is drawn somewhere else.
  function groundAt(m: MapboxMap, point: { x: number; y: number }): LngLat | null {
    const spot = m.unproject([point.x, point.y]);
    const drawn = m.project(spot);
    return Math.hypot(drawn.x - point.x, drawn.y - point.y) > 10 ? null : [spot.lng, spot.lat];
  }

  function centreOf(m: MapboxMap) {
    const { x, y } = m.project(m.getCenter());
    return { x: Math.round(x), y: Math.round(y) };
  }

  // Between a layer switch and its "style.load" the last one stays.
  function read(m: MapboxMap) {
    const at = lookingAt.current;
    if (!at || !threeD.current) return show(NOTHING);
    if (!styleReady.current) return;
    const centre = "centre" in at ? centreOf(m) : null;
    const spot = "mouse" in at ? groundAt(m, at.mouse) : "tapped" in at ? at.tapped : m.getCenter();
    if (!spot) return show(NOTHING);
    const metres = m.queryTerrainElevation(spot, { exaggerated: false });
    if (typeof metres === "number") return show({ metres: roundHeight(metres), centre });
    const loaded = m.getSource(DEM_SOURCE) && m.isSourceLoaded(DEM_SOURCE);
    show({ metres: loaded ? null : "loading", centre });
  }

  // Listens to the mouse, taps and the map's keys, until the map is removed.
  // After a tap, browsers also send pretend mouse events, so a finger is
  // told apart by its pointer events.
  function follow(m: MapboxMap) {
    const area = box.current;
    let finger = false;
    let waiting: ReturnType<typeof setTimeout> | undefined;
    let again = false;
    const soon = () => {
      if (waiting) {
        again = true;
        return;
      }
      read(m);
      waiting = setTimeout(() => {
        waiting = undefined;
        if (again) {
          again = false;
          soon();
        }
      }, HEIGHT_EVERY_MS);
    };
    const look = (at: LookingAt | null) => {
      lookingAt.current = at;
      soon();
    };
    const onPointer = (event: PointerEvent) => {
      finger = event.pointerType === "touch";
    };
    const onKey = (event: KeyboardEvent) => {
      // Not on the pins and popups, which are in the same box.
      if (event.target instanceof HTMLCanvasElement && MAP_KEYS.includes(event.key)) look({ centre: true });
    };
    const onBlur = () => {
      if (lookingAt.current && "centre" in lookingAt.current) look(null);
    };
    area?.addEventListener("pointerdown", onPointer, true);
    area?.addEventListener("pointermove", onPointer, true);
    area?.addEventListener("keydown", onKey, true);
    area?.addEventListener("focusout", onBlur);
    m.on("mousemove", (event) => {
      if (!finger) look({ mouse: { x: event.point.x, y: event.point.y } });
    });
    m.on("mouseout", () => {
      if (!finger && lookingAt.current && "mouse" in lookingAt.current) look(null);
    });
    m.on("click", (event) => {
      if (!finger) return;
      const spot = groundAt(m, event.point);
      look(spot && { tapped: spot });
    });
    // The map moved under the mouse or the cross, or more terrain arrived.
    m.on("move", () => lookingAt.current && !("tapped" in lookingAt.current) && soon());
    m.on("idle", soon);
    m.on("remove", () => {
      clearTimeout(waiting);
      area?.removeEventListener("pointerdown", onPointer, true);
      area?.removeEventListener("pointermove", onPointer, true);
      area?.removeEventListener("keydown", onKey, true);
      area?.removeEventListener("focusout", onBlur);
    });
  }

  // 2D has no heights. A tapped spot then waits for a new tap.
  function forget() {
    lookingAt.current = null;
    show(NOTHING);
  }

  return { reading, follow, forget };
}
