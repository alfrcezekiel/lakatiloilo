"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Map as MapboxMap } from "mapbox-gl";

// The enlarged map (ticket 160; moved out of PlaceMap.tsx in the code review
// of 2026-11-30): on tablets and phones (below 1024 px) the map can fill the
// whole screen. It is the same map element, made "fixed" over the page, so
// the route, traffic and layer carry over. In the page a phone needs two
// fingers to move the map (one finger scrolls the page); enlarged, one
// finger moves it (setCooperativeGestures). It acts like a dialog: the page
// behind stops scrolling, Tab stays inside, Escape or the button closes it,
// and the focus returns to where it was.
export function useEnlargedMap(
  map: RefObject<MapboxMap | null>,
  frame: RefObject<HTMLDivElement | null>,
  // False when there is no map to show: the page must scroll again.
  available: boolean,
) {
  const [wanted, setWanted] = useState(false);
  const expanded = wanted && available;
  // The button that opened the enlarged map gets the focus back.
  const opener = useRef<HTMLElement | null>(null);
  const toggleButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const m = map.current;
    if (m && m.getCooperativeGestures() === expanded) {
      // setCooperativeGestures only changes a setting: Mapbox sets the
      // touch classes (touch-action: pan-x pan-y, which hands one-finger
      // drags to the browser) and the "Use two fingers" layer when its
      // drag handler is switched on. Switching it off and on again redoes
      // them for the new mode; without this a real phone kept treating a
      // one-finger drag on the enlarged map as a page scroll.
      m.dragPan.disable();
      m.setCooperativeGestures(!expanded);
      m.dragPan.enable();
    }
    // The frame changed size: Mapbox redraws for it on the next frame.
    const frameId = requestAnimationFrame(() => map.current?.resize());
    if (!expanded) return () => cancelAnimationFrame(frameId);
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    toggleButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setWanted(false);
        return;
      }
      if (event.key !== "Tab" || !frame.current) return;
      // Keep Tab inside the enlarged map, like any dialog.
      const items = [
        ...frame.current.querySelectorAll<HTMLElement>("button, a[href], [tabindex]:not([tabindex='-1'])"),
      ].filter((el) => el.offsetParent !== null && !el.hasAttribute("disabled"));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frameId);
      root.style.overflow = before;
      document.removeEventListener("keydown", onKey);
      opener.current?.focus({ preventScroll: true });
    };
  }, [expanded, map, frame]);

  function open(from: HTMLElement) {
    opener.current = from;
    setWanted(true);
  }

  return { expanded, open, close: () => setWanted(false), toggleButton };
}
