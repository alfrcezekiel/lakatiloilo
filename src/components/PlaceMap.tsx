"use client";

import { Maximize2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Map as MapboxMap, Marker } from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapAddressCard } from "@/components/MapAddressCard";
import { MapButtons } from "@/components/MapButtons";
import { MapCentreCross, MapElevation } from "@/components/MapElevation";
import { MapRoutePanel } from "@/components/MapRoutePanel";
import { drawTrafficLines, removeTrafficLines } from "@/components/place-map-layers";
import {
  BUTTONS_WIDTH,
  DEM_SOURCE,
  DEM_URL,
  EXAGGERATION,
  FIRST_STYLE,
  FLAT_PITCH,
  INTRO_MS,
  introCamera,
  isNarrow,
  mapPanel,
  MAX_PITCH,
  openingCamera,
  pinElement,
  popupContent,
  popupWidth,
  START_LIMIT_MS,
  STYLE_LABELS,
  STYLES,
  supportsWebGL,
  type MapMode,
  type StyleId,
} from "@/components/place-map-parts";
import { useEnlargedMap } from "@/components/use-enlarged-map";
import { useMapHeight } from "@/components/use-map-height";
import { useMapRoute } from "@/components/use-map-route";
import { Skeleton } from "@/components/ui/skeleton";
import { pillButton } from "@/components/ui/button";
import { env, maybe } from "@/env";
import { LIGHT_PRESETS, type LightPreset } from "@/lib/light-preset";
import { googleDirectionsUrl, TRAFFIC_COLORS, TRAFFIC_LABELS } from "@/lib/map-route";
import { useLightPreset } from "@/lib/use-light-preset";
import { cn } from "@/lib/utils";

// The interactive map on the destination and accommodation pages (glass
// detail pages round, 2026-11-22; replaces "maps are out of scope for the
// MVP"). Mapbox GL, loaded only in the browser and only once the map is
// close to the screen, so the page's first load stays as light as before.
//
// Two views (3D maps round, ticket 178; the team chose to extend this map
// rather than add a new one). "city": Mapbox Standard, tilted, with its own
// 3D buildings, first on Streets. "terrain" (Mountains and Nature & Parks,
// ticket 179): the satellite photo over real 3D terrain, first on Satellite.
// It opens with one short camera move around the place, then the popup; a
// press on the map stops the move, and reduced motion skips it. Both views
// have the two layers Satellite and Streets, and both keep their terrain.
//
// The popup on the main pin opens without taking the keyboard focus
// (focusAfterOpen: false). Mapbox moves the focus into a popup when it
// opens, and the browser then scrolls the page to it: that was the page
// jumping to the Location section on its own (team report 2026-11-22).
//
// Satellite tiles refused (team report 2026-11-22, "429 Too Many Requests"
// on api.mapbox.com/v4/mapbox.satellite/...). Checked with curl: Mapbox
// answers every satellite tile with 429 and "x-rate-limit-limit: -1", which
// means this Mapbox account is allowed NO satellite tiles at all, not that
// the page asked too often; street tiles from the same token work. Waiting
// does not reset it; only the Mapbox account owner can (account page:
// statistics and billing, or Mapbox support). Until then, the first refused
// satellite tile switches the map to Streets, hides the layer
// buttons and says why, and no page asks for satellite tiles again during
// this visit (satelliteRefused), so the browser stops sending requests that
// can only fail. When the account allows satellite again, it comes back on
// its own after a reload.
//
// Its parts, each with its own notes (split in the code review of
// 2026-11-30): the live route (use-map-route.ts, MapRoutePanel.tsx), the
// approximate height (use-map-height.ts, MapElevation.tsx), enlarging
// (use-enlarged-map.ts), the round buttons (MapButtons.tsx) and the traffic
// and route lines (place-map-layers.ts). This file makes the map, its
// camera, layers, lighting and pin, and puts them together.
//
// Flat hills (team report 2026-11-30, Brave): Mapbox reads the terrain's
// heights from image pixels. A browser's fingerprinting protection (Brave
// by default, Firefox and others when set) changes those pixels a little,
// so Mapbox turns the terrain off: setTerrain does nothing and getTerrain
// answers null. Nothing here can or should get around a traveler's privacy
// setting; the terrain view says why it is flat, under the map.
//
// Tilt, turn, Reset view, 3D (ticket 180): the compass turns with the map
// but never tilts (team request 2026-11-30). Reset view returns to the
// opening camera, in 3D. The 3D button off means flat: terrain off and
// looking straight down, kept across layer switches. The button also
// follows the view (team request 2026-11-30): tilting a flat map (Ctrl or
// right-button drag, or fingers) turns 3D on, and a map that ends up looking
// straight down, by hand or to show a route, turns it off. In the page a
// phone needs two fingers to move the map and three to tilt it; enlarged,
// one moves it and two tilt it (Mapbox's own rules for
// cooperativeGestures).
//
// Lighting (ticket 181): dawn, day, dusk or night, like the sky over the
// place now (src/lib/light-preset.ts). Set with every style, so a layer
// switch keeps it, and changed only when it differs. The route and traffic
// lines have their own light ("line-emissive-strength"), so night does not
// dim them. `npm run dev` adds a small switch under the map to preview the
// four; a production build has no such code.
//
// The elevation chip sits above the layer buttons; on a phone under the map,
// where it cannot cover the pin, until the map is enlarged.
//
// A map that cannot start (code review 2026-11-30): the skeleton used to say
// "Loading the map…" for good when Mapbox was down. Now, START_LIMIT_MS
// after it began without a style, the address card shows instead. A style
// that did arrive but whose tiles are slow: the skeleton goes, so the
// traveler sees what there is. A hidden tab is given more time: browsers
// pause drawing there.
//
// Functions below that Mapbox or an effect keeps from an earlier render must
// read the changing things (the place, the layer, 2D or 3D, the lighting)
// from refs, never straight from a prop or state: that is what makes the
// "exhaustive-deps" exceptions safe. Reading a prop or state there would
// quietly use an old value.
//
// Pin colours: the place is coral (ticket 178), the traveler blue.
//
// "net::ERR_BLOCKED_BY_CLIENT" on events.mapbox.com in the console is an ad
// blocker stopping Mapbox's usage counter. The map does not need it.
//
// Pins are HTML markers, not style layers: they survive setStyle(), so
// switching layers never needs them added again, and
// they stay clear of the setSprite diffing quirk. Popups are built with
// textContent, never HTML, because place names come from the dashboard.
// Without NEXT_PUBLIC_MAPBOX_TOKEN, without WebGL, or when the map cannot
// start, the page shows a small glass card with the address and Get
// directions instead.

type Tone = "destination" | "accommodation";
// "Nearby places" pins and filters were removed in the code review of
// 2026-11-22: no page passed any, and the SPEC parks the feature ("Nearby
// places" using the /near endpoints, docs/LATER.md). Add them back with
// that ticket.

// diff: false loads the new style whole instead of patching the old one
// (the setSprite diffing quirk). With its lighting, so a layer switch at
// night does not flash bright. Mapbox's types mark its two font options as
// required although Mapbox treats them as optional, hence the cast to its
// own parameter type.
const newStyle = (light: LightPreset) =>
  ({ diff: false, config: { basemap: { lightPreset: light } } }) as unknown as Parameters<MapboxMap["setStyle"]>[1];

// True once Mapbox refused a satellite tile during this visit (see above).
let satelliteRefused = false;

export function PlaceMap({
  mode,
  tone,
  name,
  address,
  latitude,
  longitude,
  lightPreset = "auto",
  summitElevation,
}: {
  mode: MapMode;
  tone: Tone;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  lightPreset?: LightPreset | "auto";
  // Metres above sea level, from our database (mountains only, ticket 182).
  summitElevation?: number | null;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMap | null>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const [style, setStyle] = useState<StyleId>(() =>
    satelliteRefused ? "streets" : FIRST_STYLE[mode],
  );
  const [satelliteOff, setSatelliteOff] = useState(() => satelliteRefused);
  // The layer shown now, read when the map is built and by its error
  // handler. A ref, kept in step by pickStyle, so switching layers never
  // rebuilds the map.
  const styleRef = useRef(style);
  const [ready, setReady] = useState(false);
  // The style arrived but its tiles are slow: show what there is.
  const [slow, setSlow] = useState(false);
  // True when the browser's fingerprinting protection keeps the hills flat.
  const [flat, setFlat] = useState(false);
  const [preview, setPreview] = useState<LightPreset | "auto">(lightPreset);
  const light = useLightPreset(latitude, longitude, preview);
  const lightRef = useRef(light);
  const [threeD, setThreeD] = useState(true);
  const threeDRef = useRef(true);
  // Ends the terrain view's opening camera move, once it is running.
  const endIntro = useRef<(() => void) | null>(null);
  // True once the popup opened by itself and may still need the map slid
  // down, clear of the top panel.
  const [popupToClear, setPopupToClear] = useState(false);
  const mainMarker = useRef<Marker | null>(null);
  const gl = useRef<typeof import("mapbox-gl").default | null>(null);
  const [traffic, setTraffic] = useState(false);
  const trafficRef = useRef(false);
  // True between Mapbox's "style.load" and the next layer switch: the
  // moments our own layers (traffic, route) may be added. Not
  // map.isStyleLoaded(): that also waits for every tile to arrive, so
  // while the map moved (zooming to the route, a traveler on the move) it
  // said "no" and the traffic and route updates were skipped.
  const styleReady = useRef(false);
  // The control groups at the top and bottom of the map, measured so a
  // route is zoomed to fit in the clear space between them.
  const topControls = useRef<HTMLDivElement>(null);
  const bottomControls = useRef<HTMLDivElement>(null);
  // The place as it is now, for what outlives one render (the location
  // watch, the map's own handlers), and as the map shows it.
  const place = useRef({ name, address, latitude, longitude });
  const shown = useRef({ name, address, latitude, longitude });
  const token = maybe(() => env.NEXT_PUBLIC_MAPBOX_TOKEN);
  const { expanded, open: openLarge, close: closeLarge, toggleButton } = useEnlargedMap(map, frame, !failed);
  const { reading, follow: followHeight, forget: forgetHeight } = useMapHeight({ box, styleReady, threeD: threeDRef });
  const route = useMapRoute({ map, gl, frame, topControls, bottomControls, mainMarker, styleReady, place }, token);

  // Load Mapbox (1.9 MB, 524 KB compressed) only once the page has finished
  // loading AND the map is on screen. Lighthouse 2026-11-27, a short place
  // page on a phone: with a 400 px head start the map loaded straight away,
  // kept the phone busy for over a second (TBT 450 ms) and slowed the main
  // photo on slow 4G (LCP 4.1 s).
  useEffect(() => {
    const element = frame.current;
    if (!element || near || failed) return;
    let observer: IntersectionObserver | null = null;
    const watch = () => {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          // No WebGL (an old phone, or graphics switched off): the fallback
          // card instead of an empty box. Checked here, in the observer's
          // callback, so no state is set straight inside an effect.
          if (supportsWebGL()) setNear(true);
          else setFailed(true);
        },
        { rootMargin: "0px" },
      );
      observer.observe(element);
    };
    if (document.readyState === "complete") watch();
    else window.addEventListener("load", watch, { once: true });
    return () => {
      window.removeEventListener("load", watch);
      observer?.disconnect();
    };
  }, [near, failed]);

  useEffect(() => {
    place.current = { name, address, latitude, longitude };
  }, [name, address, latitude, longitude]);

  // One map per visit (ticket 184): the place's details are not among the
  // dependencies, so a correction from /admin never makes a new one (each is
  // a billed map load). The effect after this one shows the correction.
  useEffect(() => {
    if (!near || !token || failed || !box.current) return;
    let cancelled = false;
    let begun = false;
    let limit: ReturnType<typeof setTimeout>;
    const giveUp = () => {
      if (document.hidden) limit = setTimeout(giveUp, START_LIMIT_MS);
      else if (begun) setSlow(true);
      else setFailed(true);
    };
    limit = setTimeout(giveUp, START_LIMIT_MS);
    (async () => {
      try {
        const mapboxgl = (await import("mapbox-gl")).default;
        if (cancelled || !box.current) return;
        mapboxgl.accessToken = token;
        gl.current = mapboxgl;
        shown.current = place.current;
        const { name, latitude, longitude } = place.current;
        const intro = mode === "terrain" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const m = new mapboxgl.Map({
          container: box.current,
          style: STYLES[styleRef.current],
          config: { basemap: { lightPreset: lightRef.current } },
          center: [longitude, latitude],
          ...(intro ? introCamera() : openingCamera(mode)),
          // The page keeps scrolling over the map; Ctrl/⌘ + scroll (or two
          // fingers on a phone) moves the map.
          cooperativeGestures: true,
          attributionControl: false,
          maxPitch: MAX_PITCH,
        });
        const mapWidth = frame.current?.clientWidth ?? 0;
        if (isNarrow(mapWidth)) m.setPadding({ top: 0, bottom: 0, left: 0, right: BUTTONS_WIDTH });
        m.addControl(new mapboxgl.NavigationControl(), "top-right");
        m.addControl(new mapboxgl.ScaleControl({ unit: "metric" }), "bottom-right");
        m.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-right");
        // A missing tile is not worth a console flood. But a refused token
        // (401/403: wrong token, or this website's address is not on the
        // token's allowed URLs in the Mapbox account) means no map at all:
        // show the address card with Get directions instead of an empty box.
        m.on("error", (event) => {
          if (cancelled) return;
          // Mapbox adds the HTTP status and address to a refused request.
          const { status, url = "" } = event.error as Error & { status?: number; url?: string };
          const refused = status === 401 || status === 403 || status === 429;
          if (refused && url.includes("mapbox.satellite")) {
            if (satelliteRefused && styleRef.current === "streets") return;
            satelliteRefused = true;
            styleRef.current = "streets";
            setSatelliteOff(true);
            setStyle("streets");
            styleReady.current = false;
            m.setStyle(STYLES.streets, newStyle(lightRef.current));
            return;
          }
          if (status === 401 || status === 403) setFailed(true);
        });

        // occludedOpacity: the pin stays solid behind a 3D building or a hill.
        const main = new mapboxgl.Marker({ element: pinElement("main", name), anchor: "bottom", occludedOpacity: 1 })
          .setLngLat([longitude, latitude])
          .setPopup(
            new mapboxgl.Popup({
              offset: 52,
              maxWidth: "280px",
              focusAfterOpen: false,
              // Always above the pin. Left to choose, Mapbox flipped a tall
              // popup (an accommodation's two-line name) below the pin on a
              // phone, over the layer buttons and past the map's edge; the
              // effect that clears the top panel then makes room above.
              anchor: "bottom",
            }).setDOMContent(placePopup()),
          )
          .addTo(m);
        mainMarker.current = main;
        // Not once a route is on: its zoom ends the camera move too, and
        // the popup would cover the route.
        const showPopup = () => {
          if (cancelled || route.isOn()) return;
          if (!main.getPopup()?.isOpen()) main.togglePopup();
          setPopupToClear(true);
        };
        m.once("load", () => {
          if (cancelled) return;
          clearTimeout(limit);
          setReady(true);
          setFlat(mode === "terrain" && !m.getTerrain());
          if (!intro) {
            showPopup();
            return;
          }
          // The traveler presses anywhere on the map: they take over.
          // Nothing moves the camera after that, and the popup stays closed
          // (the same click would close it again); the pin opens it.
          const area = frame.current;
          let takenOver = false;
          const takeOver = () => {
            takenOver = true;
            m.stop();
          };
          area?.addEventListener("pointerdown", takeOver, { once: true });
          endIntro.current = takeOver;
          m.once("moveend", () => {
            endIntro.current = null;
            area?.removeEventListener("pointerdown", takeOver);
            if (!takenOver) showPopup();
          });
          m.easeTo({ center: [place.current.longitude, place.current.latitude], ...openingCamera(mode), duration: INTRO_MS });
        });
        // A layer switch loads a new style, which drops the route line:
        // draw it again on the new one.
        m.on("style.load", () => {
          styleReady.current = true;
          begun = true;
          drawScene(m);
          // A movement that ended during the layer switch.
          if (!m.isMoving()) followTilt(m);
          drawTraffic(m);
          route.draw(m);
        });

        if (mode === "terrain") followHeight(m);

        // Straight away while the traveler tilts a flat map by hand (a
        // movement we started ourselves has no originalEvent)…
        m.on("pitch", (event) => {
          if (event.originalEvent && !threeDRef.current && m.getPitch() > FLAT_PITCH) setDimension(true);
        });
        // …and once any movement is over.
        m.on("moveend", () => followTilt(m));

        map.current = m;
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(limit);
      route.end();
      mainMarker.current = null;
      endIntro.current = null;
      styleReady.current = false;
      map.current?.remove();
      map.current = null;
    };
    // Listing its functions would make a new (billed) map at every render.
    // Safe only while they read refs: see the note at the top.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near, token, failed, tone, mode]);

  // The team corrected the place in /admin while this page is open: the same
  // map shows it.
  useEffect(() => {
    const m = map.current;
    const main = mainMarker.current;
    if (!m || !main) return;
    const before = shown.current;
    const moved = before.latitude !== latitude || before.longitude !== longitude;
    if (!moved && before.name === name && before.address === address) return;
    shown.current = { name, address, latitude, longitude };

    const popup = main.getPopup();
    const wasClear = popupOverlap() === 0;
    // The popup's contents are made anew: a keyboard user on its link stays there.
    const hadFocus = !!popup?.getElement()?.querySelector("a:focus");
    main.getElement().setAttribute("aria-label", name);
    popup?.setDOMContent(placePopup());
    if (hadFocus) popup?.getElement()?.querySelector("a")?.focus({ preventScroll: true });
    if (!moved) {
      // A longer name can make the popup taller. Not for a traveler who had
      // moved the map so that it was covered already.
      if (wasClear) requestAnimationFrame(clearPopup);
      return;
    }

    main.setLngLat([longitude, latitude]);
    // A route goes to the new position, from where the traveler is.
    if (route.followPlace(m)) return;
    // They had arrived at the old position.
    if (route.route.status === "arrived") route.clear();
    if (endIntro.current) {
      m.stop();
      m.jumpTo({ center: [longitude, latitude], ...openingCamera(mode) });
    } else {
      moveTo({ center: [longitude, latitude] });
      if (m.isMoving()) m.once("moveend", clearPopup);
      else clearPopup();
    }
    // Only for a new name, address or position: with its functions listed it
    // would run at every render. Safe only while they read refs: see the top.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, address, latitude, longitude]);

  // The sky changed (or another lighting was picked): light the map anew.
  // While a style is loading, drawScene does it.
  useEffect(() => {
    if (lightRef.current === light) return;
    lightRef.current = light;
    if (styleReady.current) map.current?.setConfigProperty("basemap", "lightPreset", light);
  }, [light]);

  // The place's popup, with its details as they are now.
  function placePopup() {
    const { name, address, latitude, longitude } = place.current;
    return popupContent(
      tone === "destination" ? "This destination" : "Your stay",
      name,
      address,
      { label: "Get directions", href: googleDirectionsUrl(latitude, longitude) },
      popupWidth(frame.current?.clientWidth ?? 0),
    );
  }

  // How far the open popup reaches under the top panel, in pixels; 0 when it
  // is clear of it (a little room included), beside it, or closed.
  function popupOverlap() {
    const popup = mainMarker.current?.getPopup();
    const panel = topControls.current?.getBoundingClientRect();
    const box = popup?.isOpen() ? popup.getElement()?.getBoundingClientRect() : undefined;
    if (!box || !panel || panel.height === 0) return 0;
    const sideBySide = box.right <= panel.left || box.left >= panel.right;
    return sideBySide ? 0 : Math.max(0, panel.bottom + 12 - box.top);
  }

  // panBy with a negative y moves the map's content down.
  function clearPopup() {
    const overlap = popupOverlap();
    if (overlap > 0) map.current?.panBy([0, -overlap], { duration: 0 });
  }

  // The place's popup opens when the map loads, centred over the pin. On a
  // phone it ran under the "Route from my location" panel, which hid its
  // top and its ✕ (team report 2026-11-22). Once both are on screen,
  // measure both; if they overlap, slide the map down by exactly
  // the overlap. On a laptop they sit side by side and nothing moves.
  useEffect(() => {
    if (!popupToClear) return;
    const frameId = requestAnimationFrame(clearPopup);
    return () => cancelAnimationFrame(frameId);
    // Listing clearPopup would slide the map at every render. Safe only while
    // it reads refs: see the note at the top.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popupToClear]);

  // The view's settings, put back after every layer switch. Trees,
  // buildings and landmarks are Standard's own; Standard Satellite has none.
  function drawScene(m: MapboxMap) {
    if (styleRef.current === "streets") m.setConfigProperty("basemap", "show3dObjects", true);
    m.setConfigProperty("basemap", "lightPreset", lightRef.current);
    m.setConfigProperty("basemap", "showPointOfInterestLabels", true);
    m.setConfigProperty("basemap", "showRoadLabels", true);
    if (!m.getSource(DEM_SOURCE)) m.addSource(DEM_SOURCE, { type: "raster-dem", url: DEM_URL, tileSize: 512, maxzoom: 14 });
    drawTerrain(m);
  }

  function drawTerrain(m: MapboxMap) {
    m.setTerrain(threeDRef.current ? { source: DEM_SOURCE, exaggeration: EXAGGERATION[mode] } : null);
  }

  function drawTraffic(m: MapboxMap) {
    if (trafficRef.current && styleReady.current) drawTrafficLines(m);
  }

  function toggleTraffic() {
    const on = !trafficRef.current;
    trafficRef.current = on;
    setTraffic(on);
    const m = map.current;
    if (!m) return;
    if (on) drawTraffic(m);
    else removeTrafficLines(m);
  }

  const pickStyle = (id: StyleId) => {
    styleRef.current = id;
    setStyle(id);
    if (map.current) styleReady.current = false;
    map.current?.setStyle(STYLES[id], newStyle(light));
  };

  const moveTo = (camera: Parameters<MapboxMap["easeTo"]>[0]) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) map.current?.jumpTo(camera);
    else map.current?.easeTo({ ...camera, duration: 1200 });
  };

  // Turns the terrain on or off. Between a layer switch
  // and its "style.load" the terrain waits for drawScene.
  function setDimension(on: boolean) {
    const m = map.current;
    if (!m) return;
    threeDRef.current = on;
    setThreeD(on);
    if (styleReady.current) drawTerrain(m);
    if (!on) forgetHeight();
  }

  // The 3D button says what the map shows: tilted is 3D, flat is 2D.
  function followTilt(m: MapboxMap) {
    const tilted = m.getPitch() > FLAT_PITCH;
    if (styleReady.current && tilted !== threeDRef.current) setDimension(tilted);
  }

  const resetView = () => {
    endIntro.current?.();
    map.current?.stop();
    setDimension(true);
    moveTo({ center: [longitude, latitude], ...openingCamera(mode) });
  };

  function toggle3D() {
    const m = map.current;
    if (!m) return;
    endIntro.current?.();
    // First, so the end of an earlier movement is not read as this one's.
    m.stop();
    const on = !threeDRef.current;
    setDimension(on);
    moveTo({ pitch: on ? openingCamera(mode).pitch : 0 });
  }

  if (!token || failed) return <MapAddressCard address={address} latitude={latitude} longitude={longitude} />;

  const heights = mode === "terrain" && !flat ? reading : undefined;
  const elevation = (place: string) => (
    <MapElevation summit={summitElevation} reading={heights} ready={ready} threeD={threeD} className={place} />
  );
  const uncovered = ready || slow;

  return (
    <div>
    {/* The map's place in the page keeps its height while the map is
        enlarged, so the page under it never moves and closing returns to
        the same spot (without it the page shifted up by the map's height
        and the browser moved the scroll position to follow). */}
    <div className="relative h-120 sm:h-136">
    <div
      ref={frame}
      {...(expanded ? { role: "dialog", "aria-modal": true, "aria-label": `Map of ${name}, full screen` } : {})}
      className={cn(
        "overflow-hidden bg-slate-900",
        // h-dvh: the real visible height on a phone, under the browser bars.
        expanded
          ? "fixed inset-0 z-70 h-dvh w-full"
          : "absolute inset-0 rounded-3xl border border-white/25 shadow-2xl",
      )}
    >
      {/* size-full, not "absolute inset-0": Mapbox's own stylesheet sets
          its map box to position: relative, which beats our classes, and the
          box then had no height at all, so the map drew nothing (team report
          2026-11-22, "the map still shows nothing"). */}
      <div ref={box} className="size-full" role="region" aria-label={`Map of ${name}`} />

      {/* Until the map is ready (ticket 184): a glass skeleton over the same
          box, so the page never moves. The buttons are already in place. */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 grid place-items-center bg-linear-to-br from-teal-800 via-teal-900 to-teal-950 transition-opacity duration-500 motion-reduce:transition-none",
          uncovered && "opacity-0",
        )}
      >
        <Skeleton className={cn("absolute inset-0 rounded-none bg-white/10", uncovered && "animate-none!")} />
        <Skeleton className={cn("absolute top-3.5 left-3.5 h-14 w-56 rounded-3xl border border-white/20", uncovered && "animate-none!")} />
        <span className="glass rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[13px] font-medium text-white">
          Loading the map…
        </span>
      </div>
      {near && (
        <p role="status" className="sr-only">
          {uncovered ? "" : "Loading the map"}
        </p>
      )}

      {/* Top-left: the route preview. On a phone it stops short of the
          zoom buttons on the right. */}
      <div
        ref={topControls}
        className="absolute top-3.5 right-16 left-3.5 flex flex-col items-start gap-2 sm:right-auto sm:max-w-sm"
      >
        {ready && (
          <MapRoutePanel
            route={route.route}
            name={name}
            onStart={route.start}
            onSwitch={route.switchProfile}
            onClear={route.clear}
          />
        )}
      </div>

      {/* Bottom-left, above Mapbox's logo, which must stay visible: the layer
          buttons, or why satellite is missing. On a phone they stop short of
          Mapbox's ⓘ on the right. */}
      <div
        ref={bottomControls}
        className="absolute right-12 bottom-10 left-3.5 flex flex-col gap-2 sm:right-auto"
      >
          {traffic && (
            <ul
              aria-label="Traffic colours"
              className={cn(
                // Clear of the buttons on the right, on a phone.
                "glass mr-4 flex w-fit flex-wrap gap-x-3 gap-y-1 rounded-full border border-white/25 px-3.5 py-2 text-[11px] text-white sm:mr-0",
                mapPanel,
              )}
            >
              {(Object.keys(TRAFFIC_COLORS) as (keyof typeof TRAFFIC_COLORS)[]).map((level) => (
                <li key={level} className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-1 w-3.5 rounded-full" style={{ background: TRAFFIC_COLORS[level] }} />
                  {TRAFFIC_LABELS[level]}
                </li>
              ))}
            </ul>
          )}
      {elevation(expanded ? "" : "max-sm:hidden")}
      {satelliteOff ? (
        <p
          role="status"
          className={cn(
            "glass rounded-2xl border border-white/25 px-3.5 py-2.5 text-[13px] text-white sm:max-w-sm",
            mapPanel,
          )}
        >
          Satellite view isn&apos;t available right now, so the map shows streets.
        </p>
      ) : (
        <div
          role="group"
          aria-label="Map style"
          className={cn(
            "glass grid grid-cols-2 gap-1 rounded-full border border-white/25 p-1 sm:flex sm:w-fit",
            mapPanel,
          )}
        >
          {(Object.keys(STYLES) as StyleId[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={style === id}
              onClick={() => pickStyle(id)}
              className={cn(
                "h-11 min-w-0 cursor-pointer rounded-full px-2 text-[13px] font-semibold whitespace-nowrap transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-4",
                style === id ? "bg-white text-slate-900" : "text-white/80 hover:text-white",
              )}
            >
              {STYLE_LABELS[id]}
            </button>
          ))}
        </div>
      )}
      </div>

      {heights?.centre && threeD && <MapCentreCross at={heights.centre} />}

      <MapButtons
        ready={ready}
        threeD={threeD}
        traffic={traffic}
        expanded={expanded}
        toggleButton={toggleButton}
        onReset={resetView}
        onToggle3D={toggle3D}
        onToggleTraffic={toggleTraffic}
        onEnlarge={openLarge}
        onSmaller={closeLarge}
      />
    </div>
    </div>
    {!expanded && elevation("mt-3 sm:hidden")}
    {flat && (
      <p
        role="status"
        className="mt-3 rounded-2xl border border-white/25 bg-teal-950/60 px-4 py-3 text-[13px] leading-relaxed text-white"
      >
        The mountains look flat because your browser&apos;s fingerprinting protection turns off 3D hills. To see
        them in Brave, press the Shields icon next to the address, open Advanced controls, switch off Block
        fingerprinting for this site, and reload. You can switch it back on afterwards.
      </p>
    )}
    {/* The easy-to-find way in on tablets and phones. */}
    <button
      type="button"
      onClick={(event) => openLarge(event.currentTarget)}
      className={cn(pillButton({ kind: "glass" }), "mt-3 w-full lg:hidden")}
    >
      <Maximize2 aria-hidden="true" />
      Enlarge map
    </button>
    {process.env.NODE_ENV === "development" && (
      <label className="mt-2.5 flex items-center gap-2 px-1 text-xs text-white/80">
        Lighting (development only{ready && `, now ${light}`}):
        <select
          value={preview}
          onChange={(event) => setPreview(event.target.value as LightPreset | "auto")}
          className="h-11 rounded-lg border border-white/25 bg-teal-950 px-2 text-white"
        >
          {["auto", ...LIGHT_PRESETS].map((id) => (
            <option key={id}>{id}</option>
          ))}
        </select>
      </label>
    )}
    <p id="route-privacy" className="mt-2.5 px-1 text-xs leading-relaxed text-white/75">
      Route from my location follows your location while the route is on and shares it only with Mapbox, to
      find the way. It stops when you press ✕ or leave this page. Lakat Iloilo doesn&apos;t save it.
    </p>
    </div>
  );
}
