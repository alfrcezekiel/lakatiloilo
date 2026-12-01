"use client";

import { useRef, useState, type RefObject } from "react";
import type { Map as MapboxMap, Marker } from "mapbox-gl";
import { drawRouteLine, removeRouteLine } from "@/components/place-map-layers";
import { isNarrow, pinElement, type RouteState } from "@/components/place-map-parts";
import {
  ARRIVED_METERS,
  distanceMeters,
  firstRoute,
  locationMessage,
  mapboxDirectionsRequest,
  NO_LOCATION_SUPPORT,
  NO_ROUTE,
  REROUTE_EVERY_MS,
  ROUTE_FAILED,
  shouldReroute,
  type DirectionsRoute,
  type LngLat,
  type RouteProfile,
} from "@/lib/map-route";

// The place map's live route (ticket 159, after the one-time route preview
// of 2026-11-22; moved out of PlaceMap.tsx in the code review of
// 2026-11-30).
//
// "Route from my location" asks the browser for the traveler's position
// only when pressed, then keeps following it (watchPosition) while the
// route is on. Each position moves the blue "You" pin; once the traveler
// has moved about 40 m, and at most every 15 seconds (shouldReroute in
// src/lib/map-route.ts), Mapbox Directions is asked again for the road
// from there to the place, and the line, time and distance update. Within
// about 50 m of the place it says "You've arrived" and stops. ✕ and leaving
// the page stop it too (clearWatch). The position goes to Mapbox only:
// never to our backend, never saved. The place's position is its latitude
// and longitude from the database.
//
// The place moved (ticket 184): the route goes to the new position. If
// asking for it fails, for example on a weak signal, the location is still
// followed and it is asked again every 15 seconds (code review 2026-11-30;
// before, the route stopped with an error).
//
// Everything that outlives one render is in a ref, so a function the
// browser or Mapbox kept from an earlier render still reads the newest.

export type MapRefs = {
  map: RefObject<MapboxMap | null>;
  gl: RefObject<typeof import("mapbox-gl").default | null>;
  frame: RefObject<HTMLDivElement | null>;
  topControls: RefObject<HTMLDivElement | null>;
  bottomControls: RefObject<HTMLDivElement | null>;
  mainMarker: RefObject<Marker | null>;
  styleReady: RefObject<boolean>;
  place: RefObject<{ latitude: number; longitude: number }>;
};

export function useMapRoute(
  { map, gl, frame, topControls, bottomControls, mainMarker, styleReady, place }: MapRefs,
  token: string | undefined,
) {
  const [route, setRoute] = useState<RouteState>({ status: "idle" });
  // The route line and the traveler's position, kept for redrawing after a
  // layer switch and for switching between Car and Walk without asking for
  // the location again.
  const line = useRef<DirectionsRoute["geometry"] | null>(null);
  const from = useRef<LngLat | null>(null);
  const youMarker = useRef<Marker | null>(null);
  const request = useRef<AbortController | null>(null);
  // The browser's watch id, where and when the route was last fetched, and
  // the travel mode the watch uses.
  const watchId = useRef<number | null>(null);
  const lastRouted = useRef<LngLat | null>(null);
  const lastFetch = useRef(0);
  const profileRef = useRef<RouteProfile>("driving");
  // True from the moment the place moves until the route to it is found.
  const placeMoved = useRef(false);
  const retry = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const target = (): LngLat => [place.current.longitude, place.current.latitude];

  // The browser stops reading the traveler's location.
  function stopWatching() {
    clearTimeout(retry.current);
    placeMoved.current = false;
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
  }

  function draw(m: MapboxMap) {
    if (line.current && styleReady.current) drawRouteLine(m, line.current);
  }

  function removeLine(m: MapboxMap) {
    line.current = null;
    // Mid layer switch the old style is gone, and its route line with it.
    if (styleReady.current) removeRouteLine(m);
  }

  // Everything off, without redrawing: the map itself is going.
  function end() {
    stopWatching();
    lastRouted.current = null;
    request.current?.abort();
    line.current = null;
    youMarker.current = null;
  }

  function clear() {
    if (map.current) removeLine(map.current);
    youMarker.current?.remove();
    end();
    setRoute({ status: "idle" });
  }

  // Puts the blue "You" pin at the traveler's position (or moves it).
  function placeYou(m: MapboxMap, at: LngLat) {
    if (youMarker.current) youMarker.current.setLngLat(at);
    else if (gl.current) {
      youMarker.current = new gl.current.Marker({ element: pinElement("you", "Your location"), anchor: "bottom" })
        .setLngLat(at)
        .addTo(m);
    }
  }

  // Zooms to show the whole route in the clear space between the controls at
  // the top and the bottom of the map (their height changes: the Traffic
  // legend, two-line notes on a phone), so neither pin ends up under a panel.
  function fitRoute(m: MapboxMap, geometry: DirectionsRoute["geometry"], start: LngLat, duration: number) {
    if (!gl.current || !frame.current) return;
    const bounds = geometry.coordinates.reduce(
      (box, point) => box.extend(point),
      new gl.current.LngLatBounds(start, start),
    );
    const area = frame.current.getBoundingClientRect();
    const room = Math.max(0, area.height - 100) / 2;
    const top = Math.min(room, (topControls.current?.getBoundingClientRect().bottom ?? area.top + 96) - area.top + 60);
    const bottom = Math.min(room, area.bottom - (bottomControls.current?.getBoundingClientRect().top ?? area.bottom - 70) + 16);
    m.fitBounds(bounds, { padding: { top, bottom, left: 50, right: isNarrow(area.width) ? 16 : 70 }, maxZoom: 16, duration });
  }

  // Asks Mapbox for the road from `start` to the place and shows it.
  // fit: zoom to the whole route (the first route, Car / Walk, or a place
  // that moved); a live update keeps the traveler's own zoom and only
  // follows them if they leave the screen.
  async function load(profile: RouteProfile, start: LngLat, fit: boolean) {
    const m = map.current;
    if (!m || !token) return;
    clearTimeout(retry.current);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    lastRouted.current = start;
    lastFetch.current = Date.now();
    if (fit) setRoute({ status: "loading", profile, retrying: placeMoved.current });
    // Mapbox could not be reached, or answered with an error.
    const failed = () => {
      // A live update that fails keeps the last route on screen.
      if (controller.signal.aborted || !fit) return;
      if (placeMoved.current && watchId.current !== null) {
        retry.current = setTimeout(() => {
          if (watchId.current !== null && from.current) void load(profileRef.current, from.current, true);
        }, REROUTE_EVERY_MS);
        return;
      }
      stopWatching();
      setRoute({ status: "error", message: ROUTE_FAILED });
    };
    try {
      const response = await fetch(mapboxDirectionsRequest(profile, start, target(), token), {
        signal: controller.signal,
      });
      const found = firstRoute(await response.json().catch(() => null));
      if (controller.signal.aborted) return;
      if (!found) {
        if (!response.ok) return failed();
        // There is no road there: asking again would not help.
        if (!fit) return;
        stopWatching();
        setRoute({ status: "error", message: NO_ROUTE });
        return;
      }
      placeMoved.current = false;
      line.current = found.geometry;
      draw(m);
      placeYou(m, start);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (fit) {
        // The place's popup would cover the route; its pin stays.
        if (mainMarker.current?.getPopup()?.isOpen()) mainMarker.current.togglePopup();
        fitRoute(m, found.geometry, start, reduce ? 0 : 1200);
      } else if (!m.getBounds()?.contains(start)) {
        m.easeTo({ center: start, duration: reduce ? 0 : 800 });
      }
      setRoute({ status: "shown", profile, distance: found.distance, duration: found.duration });
    } catch {
      failed();
    }
  }

  // Each new position from the browser while the route is on.
  function onPosition(position: GeolocationPosition) {
    const m = map.current;
    if (!m) return;
    const here: LngLat = [position.coords.longitude, position.coords.latitude];
    from.current = here;
    if (distanceMeters(here, target()) <= ARRIVED_METERS) {
      stopWatching();
      request.current?.abort();
      placeYou(m, here);
      setRoute({ status: "arrived" });
      return;
    }
    if (!lastRouted.current) {
      void load(profileRef.current, here, true);
      return;
    }
    placeYou(m, here);
    // While the route to a moved place is being asked for, its retry uses
    // the newest position.
    if (!placeMoved.current && shouldReroute(lastRouted.current, here, lastFetch.current, Date.now())) {
      void load(profileRef.current, here, false);
    }
  }

  // "Route from my location": the browser asks the traveler first, then
  // keeps sending their position until the route is cleared.
  function start(profile: RouteProfile) {
    if (!("geolocation" in navigator)) {
      setRoute({ status: "error", message: NO_LOCATION_SUPPORT });
      return;
    }
    stopWatching();
    profileRef.current = profile;
    lastRouted.current = null;
    setRoute({ status: "locating", profile });
    watchId.current = navigator.geolocation.watchPosition(
      onPosition,
      (error) => {
        // Once the route is on, a slow or lost GPS fix keeps the last
        // route; only a refusal (or no first fix) stops and explains.
        if (lastRouted.current && error.code !== 1) return;
        stopWatching();
        setRoute({ status: "error", message: locationMessage(error.code) });
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 },
    );
  }

  // Car / Walk while the route is on: same position, new route, and the
  // live updates use the new mode from now on.
  function switchProfile(profile: RouteProfile) {
    profileRef.current = profile;
    if (from.current && watchId.current !== null) void load(profile, from.current, true);
    else start(profile);
  }

  // The place moved: a route that is on goes to the new position, from where
  // the traveler is. True when there was one.
  function followPlace(m: MapboxMap) {
    if (watchId.current === null || !lastRouted.current || !from.current) return false;
    placeMoved.current = true;
    removeLine(m);
    void load(profileRef.current, from.current, true);
    return true;
  }

  // A route is on, or was asked for, so the popup should not open over it.
  const isOn = () => lastRouted.current !== null;

  return { route, start, switchProfile, clear, end, draw, followPlace, isOn };
}
