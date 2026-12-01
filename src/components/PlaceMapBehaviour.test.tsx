import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlaceMap } from "./PlaceMap";
import { introCamera, openingCamera } from "./place-map-parts";

// What the place map does once it is on screen (tickets 179 to 184), with a
// pretend Mapbox that only records what the map was asked to do. Pretend
// location and route answers too: nothing leaves this computer.
const { pretend } = vi.hoisted(() => {
  type Handler = (event?: unknown) => void;
  const pretend = {
    options: {} as Record<string, unknown>,
    handlers: {} as Record<string, Handler[]>,
    moves: [] as Record<string, unknown>[],
    stops: 0,
    popupOpen: false,
    // What Mapbox answers once its terrain is on; null when it refused.
    terrain: {} as object | null,
    config: [] as [string, unknown][],
    styleOptions: {} as object,
    pitch: 60,
    refuses: false,
    // Mapbox's height for any point, and what it was asked.
    metres: 563 as number | null,
    asked: [] as { at: unknown; options: unknown }[],
    loaded: true,
    // Where Mapbox draws the place it answers for a screen point.
    maps: 0,
    removed: 0,
    pinAt: [] as [number, number][],
    pin: null as HTMLElement | null,
    popup: null as HTMLElement | null,
    sources: {} as Record<string, object>,
    drawnAt: null as { x: number; y: number } | null,
    fire(name: string, event?: unknown) {
      const waiting = pretend.handlers[name] ?? [];
      // What was listened to with once() is heard once.
      pretend.handlers[name] = waiting.filter((run) => !(run as { once?: boolean }).once);
      waiting.forEach((run) => run(event));
    },
    reset() {
      Object.assign(pretend, { options: {}, handlers: {}, moves: [], stops: 0, popupOpen: false, terrain: {}, pitch: 60, refuses: false, config: [], styleOptions: {}, metres: 563, asked: [], loaded: true, drawnAt: null, maps: 0, removed: 0, pinAt: [], pin: null, popup: null, sources: {} });
    },
  };
  return { pretend };
});

vi.mock("mapbox-gl", () => {
  const on = (name: string, run: () => void) => (pretend.handlers[name] ??= []).push(run);
  const once = (name: string, run: () => void) => on(name, Object.assign(() => run(), { once: true }));
  class Map {
    constructor(options: Record<string, unknown>) {
      pretend.options = options;
      pretend.maps += 1;
    }
    on = on;
    once = once;
    addControl() {}
    setPadding() {}
    setConfigProperty = (_import: string, name: string, value: unknown) => pretend.config.push([name, value]);
    getSource = (id: string) => (id === "lakat-dem" ? {} : pretend.sources[id]);
    getLayer = () => undefined;
    addLayer() {}
    removeSource = (id: string) => void delete pretend.sources[id];
    getBounds = () => ({ contains: () => true });
    fitBounds = () => pretend.moves.push({ fit: true });
    isSourceLoaded = () => pretend.loaded;
    unproject = (point: [number, number]) => ({ lng: point[0], lat: point[1] });
    getCenter = () => ({ lng: 150, lat: 90 });
    project = (at: { lng: number; lat: number }) => pretend.drawnAt ?? { x: at.lng, y: at.lat };
    queryTerrainElevation = (at: unknown, options: unknown) => {
      pretend.asked.push({ at, options });
      return pretend.terrain ? pretend.metres : null;
    };
    addSource = (id: string, source: object) => void (pretend.sources[id] = source);
    setTerrain = (terrain: object | null) => (pretend.terrain = pretend.refuses ? null : terrain);
    getPitch = () => pretend.pitch;
    isMoving = () => false;
    setStyle = (_style: string, options: object) => (pretend.styleOptions = options);
    jumpTo = (move: Record<string, unknown>) => pretend.moves.push(move);
    remove = () => void (pretend.removed += 1);
    resize() {}
    getCooperativeGestures = () => true;
    setCooperativeGestures() {}
    dragPan = { disable() {}, enable() {} };
    getTerrain = () => pretend.terrain;
    easeTo = (move: Record<string, unknown>) => pretend.moves.push(move);
    stop() {
      pretend.stops += 1;
      pretend.fire("moveend");
    }
  }
  class Marker {
    constructor({ element }: { element: HTMLElement }) {
      if (!pretend.pin) pretend.pin = element;
      this.main = pretend.pin === element;
    }
    main: boolean;
    setLngLat = (at: [number, number]) => {
      if (this.main) pretend.pinAt.push(at);
      return this;
    };
    setPopup = () => this;
    getElement = () => pretend.pin;
    remove() {}
    addTo = () => this;
    getPopup = () => ({ isOpen: () => pretend.popupOpen, getElement: () => undefined, setDOMContent: (content: HTMLElement) => (pretend.popup = content) });
    togglePopup = () => {
      pretend.popupOpen = !pretend.popupOpen;
    };
  }
  class Popup {
    setDOMContent = (content: HTMLElement) => {
      pretend.popup = content;
      return this;
    };
  }
  class Control {}
  class LngLatBounds {
    extend = () => this;
  }
  return {
    default: { Map, Marker, Popup, LngLatBounds, NavigationControl: Control, ScaleControl: Control, AttributionControl: Control },
  };
});

let reduced = false;

beforeEach(() => {
  pretend.reset();
  reduced = false;
  vi.stubEnv("NEXT_PUBLIC_MAPBOX_TOKEN", "pk.test-token");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduced && query.includes("reduced-motion") }));
  vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private seen: (entries: { isIntersecting: boolean }[]) => void) {}
      observe() {
        queueMicrotask(() => this.seen([{ isIntersecting: true }]));
      }
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

// As a browser with fingerprinting protection does.
const refuseTerrain = () => {
  pretend.refuses = true;
};

async function openMap(mode: "terrain" | "city", lightPreset?: "night") {
  render(<PlaceMap mode={mode} lightPreset={lightPreset} tone="destination" name="Mount Talabukon" address="Igbaras" latitude={10.756} longitude={122.215} />);
  await vi.waitFor(() => expect(pretend.handlers.load).toHaveLength(1));
  act(() => {
    pretend.fire("style.load");
    pretend.fire("load");
  });
}

describe("the terrain view's camera move", () => {
  it("moves once to the opening view, and opens the popup only when it is done", async () => {
    await openMap("terrain");

    expect(pretend.options).toMatchObject(introCamera());
    expect(pretend.moves).toEqual([expect.objectContaining(openingCamera("terrain"))]);
    expect(pretend.popupOpen).toBe(false);

    act(() => pretend.fire("moveend"));

    expect(pretend.popupOpen).toBe(true);
    expect(pretend.moves).toHaveLength(1);
  });

  it("stops when the traveler presses the map, and leaves the popup closed", async () => {
    await openMap("terrain");

    act(() => void fireEvent.pointerDown(screen.getByRole("region", { name: /Map of/ })));

    expect(pretend.stops).toBe(1);
    expect(pretend.popupOpen).toBe(false);

    // Over: a second press stops nothing.
    act(() => void fireEvent.pointerDown(screen.getByRole("region", { name: /Map of/ })));
    expect(pretend.stops).toBe(1);
  });

  it("does not move with reduced motion", async () => {
    reduced = true;
    await openMap("terrain");

    expect(pretend.options).toMatchObject(openingCamera("terrain"));
    expect(pretend.moves).toHaveLength(0);
    expect(pretend.popupOpen).toBe(true);
  });

  it("is not on the city view", async () => {
    await openMap("city");

    expect(pretend.options).toMatchObject(openingCamera("city"));
    expect(pretend.moves).toHaveLength(0);
    expect(pretend.popupOpen).toBe(true);
  });
});

describe("a browser whose fingerprinting protection keeps the hills flat (Brave, 2026-11-30)", () => {
  const note = () => screen.queryByText(/turns off 3D hills/);

  it("says why on the terrain view", async () => {
    refuseTerrain();
    await openMap("terrain");

    expect(note()).toBeInTheDocument();
  });

  it("says nothing when the hills are there", async () => {
    await openMap("terrain");

    expect(note()).not.toBeInTheDocument();
  });

  it("says nothing on the city view, whose ground is flat anyway", async () => {
    refuseTerrain();
    await openMap("city");

    expect(note()).not.toBeInTheDocument();
  });
});

describe("Reset view and 3D (ticket 180)", () => {
  // The movement ends with the map tilted this much.
  const endMoveAt = (pitch: number) =>
    act(() => {
      pretend.pitch = pitch;
      pretend.fire("moveend");
    });
  const dimension = () => screen.getByRole("button", { name: /^[23]D view/ });
  const is3D = (on: boolean) => {
    expect(dimension()).toHaveTextContent(on ? "3D" : "2D");
    expect(dimension()).toHaveAccessibleName(on ? "3D view, switch to 2D" : "2D view, switch to 3D");
  };
  const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

  it("3D off is flat: terrain off and straight down", async () => {
    await openMap("city");

    fireEvent.click(dimension());
    endMoveAt(0);

    is3D(false);
    expect(pretend.terrain).toBeNull();
    expect(pretend.moves.at(-1)).toMatchObject({ pitch: 0 });
  });

  it("3D on again brings back the terrain and the tilt", async () => {
    await openMap("city");

    fireEvent.click(dimension());
    endMoveAt(0);
    fireEvent.click(dimension());

    expect(pretend.terrain).not.toBeNull();
    expect(pretend.moves.at(-1)).toMatchObject({ pitch: openingCamera("city").pitch });
  });

  it("stays flat through a layer switch", async () => {
    await openMap("city");

    fireEvent.click(dimension());
    endMoveAt(0);
    press("Satellite");
    // What the new style brings with it, until the map's own settings run.
    pretend.terrain = {};
    act(() => pretend.fire("style.load"));

    expect(pretend.terrain).toBeNull();
  });

  it("Reset view returns to the opening camera, in 3D", async () => {
    await openMap("terrain");
    act(() => pretend.fire("moveend"));
    fireEvent.click(dimension());

    press("Reset view");

    is3D(true);
    expect(pretend.moves.at(-1)).toMatchObject({ center: [122.215, 10.756], ...openingCamera("terrain") });
  });

  it("with reduced motion they change without a glide", async () => {
    reduced = true;
    await openMap("city");

    fireEvent.click(dimension());

    expect(pretend.moves.at(-1)).not.toHaveProperty("duration");
  });

  it("pressed during the opening camera move, they end it and no popup opens over the map", async () => {
    await openMap("terrain");

    press("Reset view");

    expect(pretend.stops).toBeGreaterThan(0);
    expect(pretend.popupOpen).toBe(false);
  });

  it("tilting the flat map by hand turns 3D on straight away", async () => {
    await openMap("city");
    fireEvent.click(dimension());
    endMoveAt(0);

    act(() => {
      pretend.pitch = 12;
      pretend.fire("pitch", { originalEvent: {} });
    });

    is3D(true);
    expect(pretend.terrain).not.toBeNull();
  });

  it("the map's own way down to flat does not turn 3D back on", async () => {
    await openMap("city");
    fireEvent.click(dimension());

    act(() => {
      pretend.pitch = 30;
      pretend.fire("pitch", {});
    });

    is3D(false);
  });

  it("a map that ends up looking straight down (by hand, or to show a route) turns 3D off", async () => {
    await openMap("city");

    endMoveAt(0);

    is3D(false);
    expect(pretend.terrain).toBeNull();
  });

  it("a flat map moved or zoomed without tilting stays 2D", async () => {
    await openMap("city");
    fireEvent.click(dimension());
    endMoveAt(0);

    endMoveAt(0.4);

    is3D(false);
  });
});

describe("lighting (ticket 181)", () => {
  const lights = () => pretend.config.filter(([name]) => name === "lightPreset").map(([, value]) => value);

  it.each(["terrain", "city"] as const)("the %s view opens in its lighting and sets it with the style", async (mode) => {
    await openMap(mode, "night");

    expect(pretend.options).toMatchObject({ config: { basemap: { lightPreset: "night" } } });
    expect(lights()).toEqual(["night"]);
  });

  it("a layer switch keeps it", async () => {
    await openMap("city", "night");

    fireEvent.click(screen.getByRole("button", { name: "Satellite" }));
    act(() => pretend.fire("style.load"));

    expect(pretend.styleOptions).toMatchObject({ diff: false, config: { basemap: { lightPreset: "night" } } });
    expect(lights()).toEqual(["night", "night"]);
  });

  it("changes on the map only when it differs", async () => {
    // This place is west of Iloilo City: its dusk ends at about 17:48:45.
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"], now: new Date("2026-11-30T17:48:10+08:00") });
    await openMap("city");
    expect(lights()).toEqual(["dusk"]);

    act(() => void vi.advanceTimersByTime(60_000));
    expect(lights()).toEqual(["dusk", "night"]);

    act(() => void vi.advanceTimersByTime(5 * 60_000));
    expect(lights()).toEqual(["dusk", "night"]);
    vi.useRealTimers();
  });

  it("has no preview switch outside development", async () => {
    await openMap("city");

    expect(screen.queryByText(/development only/)).not.toBeInTheDocument();
  });
});

describe("the approximate height (ticket 183)", () => {
  // Twice in the page, for phones and for wider screens (CSS shows one).
  const says = (text: RegExp) => screen.queryAllByText((_, e) => e?.tagName === "P" && text.test(e.textContent ?? "")).length > 0;
  // jsdom's pointer events carry no pointerType.
  const pointer = (type: string, pointerType: string) =>
    fireEvent(screen.getByRole("region", { name: /Map of/ }), Object.assign(new Event(type, { bubbles: true }), { pointerType }));
  const mouseAt = (x: number, y: number) =>
    act(() => {
      pointer("pointermove", "mouse");
      pretend.fire("mousemove", { point: { x, y } });
    });
  // The pretend map's places are its screen points.
  const tapAt = (x: number, y: number) =>
    act(() => {
      pointer("pointerdown", "touch");
      pretend.fire("mousemove", { point: { x: 1, y: 1 } });
      pretend.fire("click", { point: { x, y } });
    });

  it("follows the mouse with the real height, rounded", async () => {
    await openMap("terrain");
    expect(says(/^Point, tap or use arrow keys/)).toBe(true);

    mouseAt(20, 30);

    expect(says(/^About 560 m here \(approximate\)$/)).toBe(true);
    expect(pretend.asked.at(-1)?.options).toEqual({ exaggerated: false });
  });

  it("changes at most ten times a second, and ends on the last place", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await openMap("terrain");

    for (let x = 0; x < 50; x++) mouseAt(x, 5);
    const atOnce = pretend.asked.length;
    act(() => void vi.advanceTimersByTime(100));

    expect(atOnce).toBe(1);
    expect(pretend.asked).toHaveLength(2);
    expect(pretend.asked[1].at).toEqual([49, 5]);
    vi.useRealTimers();
  });

  it("answers a tap, for the spot tapped", async () => {
    await openMap("terrain");

    tapAt(122.2, 10.7);

    expect(says(/^About 560 m here/)).toBe(true);
    expect(pretend.asked.map((a) => a.at)).toEqual([[122.2, 10.7]]);
  });

  it("goes back to the hint when the mouse leaves, but a tap stays", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await openMap("terrain");

    mouseAt(1, 2);
    act(() => void vi.advanceTimersByTime(100));
    act(() => pretend.fire("mouseout"));
    expect(says(/^Point, tap or use/)).toBe(true);

    act(() => void vi.advanceTimersByTime(100));
    tapAt(122.2, 10.7);
    act(() => pretend.fire("mouseout"));
    expect(says(/^About 560 m/)).toBe(true);
    vi.useRealTimers();
  });

  it("in 2D says to switch to 3D", async () => {
    await openMap("terrain");
    mouseAt(1, 2);

    fireEvent.click(screen.getByRole("button", { name: "3D view, switch to 2D" }));

    expect(says(/^Switch to 3D to see heights\.$/)).toBe(true);
    expect(says(/^About/)).toBe(false);
  });

  it("says to wait while the terrain loads, then shows the height", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await openMap("terrain");
    Object.assign(pretend, { metres: null, loaded: false });

    tapAt(122.2, 10.7);
    expect(says(/^Wait a moment for the hills to load\.$/)).toBe(true);

    Object.assign(pretend, { metres: 12, loaded: true });
    act(() => void vi.advanceTimersByTime(100));
    act(() => pretend.fire("idle"));
    expect(says(/^About 10 m here/)).toBe(true);
    vi.useRealTimers();
  });

  describe("with the keyboard (code review 2026-11-30)", () => {
    const pressOnMap = (key: string) => {
      const region = screen.getByRole("region", { name: /Map of/ });
      const canvas = region.querySelector("canvas") ?? region.appendChild(document.createElement("canvas"));
      act(() => void fireEvent.keyDown(canvas, { key }));
      return canvas;
    };
    const cross = () => document.querySelector('svg[style*="left"]');

    it("reads the centre of the map, marked with a cross", async () => {
      await openMap("terrain");

      pressOnMap("ArrowLeft");

      expect(says(/^About 560 m at the cross \(approximate\)$/)).toBe(true);
      expect(pretend.asked.at(-1)?.at).toEqual({ lng: 150, lat: 90 });
      expect(cross()).toHaveStyle({ left: "150px", top: "90px" });
    });

    it("ignores keys that do not move the map", async () => {
      await openMap("terrain");

      pressOnMap("a");

      expect(says(/^Point, tap/)).toBe(true);
      expect(cross()).toBeNull();
    });

    it("stops when the map loses the focus, and the mouse takes over", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      await openMap("terrain");
      const canvas = pressOnMap("ArrowUp");

      act(() => void vi.advanceTimersByTime(100));
      act(() => void fireEvent.focusOut(canvas));
      expect(says(/^Point, tap/)).toBe(true);
      expect(cross()).toBeNull();

      act(() => void vi.advanceTimersByTime(100));
      mouseAt(3, 4);
      expect(says(/^About 560 m here/)).toBe(true);
      vi.useRealTimers();
    });

    it("has no cross in 2D", async () => {
      await openMap("terrain");
      pressOnMap("ArrowUp");

      fireEvent.click(screen.getByRole("button", { name: "3D view, switch to 2D" }));

      expect(cross()).toBeNull();
    });
  });

  it("shows no height for a tap on the sky", async () => {
    await openMap("terrain");
    pretend.drawnAt = { x: 900, y: 900 };

    tapAt(1, 2);

    expect(says(/^About/)).toBe(false);
    expect(pretend.asked).toHaveLength(0);
  });

  it("shows no height for the sky under the mouse", async () => {
    await openMap("terrain");
    pretend.drawnAt = { x: 900, y: 900 };

    mouseAt(1, 2);

    expect(says(/^About/)).toBe(false);
    expect(pretend.asked).toHaveLength(0);
  });

  it("has no line where the browser turns the terrain off", async () => {
    refuseTerrain();
    await openMap("terrain");

    mouseAt(1, 2);

    expect(says(/^(About|Point, tap|Switch to 3D|Wait a moment)/)).toBe(false);
  });

  it("is not on the city view", async () => {
    await openMap("city");

    expect(says(/^(About|Point, tap|Switch to 3D|Wait a moment)/)).toBe(false);
  });

  it("is not read aloud at every change", async () => {
    await openMap("terrain");
    mouseAt(1, 2);

    const line = screen.getAllByText((_, e) => e?.tagName === "P" && /^About/.test(e.textContent ?? ""))[0];
    expect(line.closest("[aria-live], [role=status], [role=alert]")).toBeNull();
  });
});

describe("one map per visit (ticket 184)", () => {
  type Place = { name: string; address: string; latitude: number; longitude: number };
  const BEFORE: Place = { name: "Mount Talabukon", address: "Igbaras", latitude: 10.756, longitude: 122.215 };
  const map = (place: Place, mode: "terrain" | "city" = "city") => <PlaceMap mode={mode} tone="destination" {...place} />;

  async function openPlace(mode: "terrain" | "city" = "city") {
    const view = render(map(BEFORE, mode));
    await vi.waitFor(() => expect(pretend.handlers.load).toHaveLength(1));
    act(() => {
      pretend.fire("style.load");
      pretend.fire("load");
    });
    return { ...view, correct: (change: Partial<Place>) => view.rerender(map({ ...BEFORE, ...change }, mode)) };
  }

  it("a new name and address reach the pin and the popup, and the camera stays", async () => {
    const { correct } = await openPlace();
    const moves = pretend.moves.length;

    correct({ name: "Mount Corrected", address: "Miagao, Iloilo" });

    expect(pretend.popup).toHaveTextContent(/Mount Corrected.*Miagao, Iloilo/);
    expect(pretend.pin).toHaveAttribute("aria-label", "Mount Corrected");
    expect(pretend.moves).toHaveLength(moves);
    expect([pretend.maps, pretend.removed]).toEqual([1, 0]);
  });

  it("a new position moves the pin, the camera and Get directions", async () => {
    const { correct } = await openPlace();

    correct({ latitude: 10.8, longitude: 122.3 });

    expect(pretend.pinAt.at(-1)).toEqual([122.3, 10.8]);
    expect(pretend.moves.at(-1)).toMatchObject({ center: [122.3, 10.8] });
    expect(pretend.popup?.querySelector("a")?.href).toContain("10.8");
    expect([pretend.maps, pretend.removed]).toEqual([1, 0]);
  });

  it("Reset view goes to the new position", async () => {
    const { correct } = await openPlace();
    correct({ latitude: 10.8, longitude: 122.3 });

    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));

    expect(pretend.moves.at(-1)).toMatchObject({ center: [122.3, 10.8], ...openingCamera("city") });
  });

  it("a new position during the opening camera move ends it there, and the popup opens", async () => {
    const { correct } = await openPlace("terrain");

    correct({ latitude: 10.8, longitude: 122.3 });

    expect(pretend.moves.at(-1)).toMatchObject({ center: [122.3, 10.8], ...openingCamera("terrain") });
    expect(pretend.popupOpen).toBe(true);
  });

  it("the same details again (any other change to the place) do nothing", async () => {
    const { correct } = await openPlace();
    const before = [pretend.moves.length, pretend.pinAt.length, pretend.popup];

    correct({});

    expect([pretend.moves.length, pretend.pinAt.length, pretend.popup]).toEqual(before);
  });

  describe("with a route on", () => {
    const asked: string[] = [];
    const clearWatch = vi.fn();
    let seeAt: (at: [number, number]) => void;
    // Before the pretend location goes away: leaving stops reading it.
    afterEach(cleanup);

    async function startRoute() {
      asked.length = 0;
      clearWatch.mockClear();
      vi.stubGlobal("navigator", Object.assign(Object.create(navigator), {
        geolocation: {
          watchPosition: (seen: (p: unknown) => void) => {
            seeAt = ([longitude, latitude]) => seen({ coords: { longitude, latitude } });
            return 7;
          },
          clearWatch,
        },
      }));
      vi.stubGlobal("fetch", async (url: string) => {
        asked.push(String(url));
        return new Response(JSON.stringify({ routes: [{ distance: 5000, duration: 600, geometry: { type: "LineString", coordinates: [[122.1, 10.7], [122.2, 10.75]] } }] }));
      });
      const place = await openPlace();
      fireEvent.click(screen.getByRole("button", { name: "Route from my location" }));
      await act(async () => seeAt([122.1, 10.7]));
      await screen.findByText("Live");
      return place;
    }

    it("a new name or address leaves it alone", async () => {
      const { correct } = await startRoute();

      correct({ name: "Mount Corrected", address: "Miagao, Iloilo" });

      expect(screen.getByText("Live")).toBeInTheDocument();
      expect(asked).toHaveLength(1);
      expect(clearWatch).not.toHaveBeenCalled();
    });

    it("a new position asks for the road there, from where the traveler is", async () => {
      const { correct } = await startRoute();

      correct({ latitude: 10.8, longitude: 122.3 });
      await screen.findByText("Live");

      expect(asked).toHaveLength(2);
      expect(decodeURIComponent(asked[1])).toContain("122.10000,10.70000;122.30000,10.80000");
      expect(clearWatch).not.toHaveBeenCalled();
    });

    describe("when asking for the way to the new position fails (code review 2026-11-30)", () => {
      const failWith = (answer: () => Promise<Response>) => {
        const good = globalThis.fetch;
        vi.stubGlobal("fetch", async (url: string) => {
          asked.push(String(url));
          return answer();
        });
        return () => vi.stubGlobal("fetch", good);
      };

      it.each([
        ["no connection", () => Promise.reject(new TypeError("Failed to fetch"))],
        ["a Mapbox error", async () => new Response("{}", { status: 500 })],
      ])("%s: keeps following, and asks again until it works", async (_what, answer) => {
        const { correct } = await startRoute();
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const mend = failWith(answer);
        correct({ latitude: 10.8, longitude: 122.3 });
        await act(async () => {});

        expect(screen.getByText("Finding the way to the new spot…")).toBeInTheDocument();
        expect(clearWatch).not.toHaveBeenCalled();

        // The traveler moved on meanwhile: from there, once it works.
        await act(async () => seeAt([122.12, 10.71]));
        mend();
        await act(async () => vi.advanceTimersByTime(15_000));

        expect(screen.getByText("Live")).toBeInTheDocument();
        expect(asked.at(-1)).toContain("122.12000,10.71000;122.30000,10.80000");
        vi.useRealTimers();
      });

      it("✕ stops asking", async () => {
        const { correct } = await startRoute();
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        failWith(() => Promise.reject(new TypeError("Failed to fetch")));
        correct({ latitude: 10.8, longitude: 122.3 });
        await act(async () => {});
        const before = asked.length;

        fireEvent.click(screen.getByRole("button", { name: "Stop and clear the route" }));
        await act(async () => vi.advanceTimersByTime(60_000));

        expect(asked).toHaveLength(before);
        expect(clearWatch).toHaveBeenCalledWith(7);
        vi.useRealTimers();
      });

      it("says so when there is no road there, and stops", async () => {
        const { correct } = await startRoute();
        failWith(async () => new Response(JSON.stringify({ code: "NoRoute", routes: [] })));
        correct({ latitude: 10.8, longitude: 122.3 });

        expect(await screen.findByText(/couldn't find a route/)).toBeInTheDocument();
        expect(clearWatch).toHaveBeenCalledWith(7);
      });
    });

    it("then arrives at the new position, not the old one", async () => {
      const { correct } = await startRoute();
      correct({ latitude: 10.8, longitude: 122.3 });
      await screen.findByText("Live");

      await act(async () => seeAt([BEFORE.longitude, BEFORE.latitude]));
      expect(screen.queryByText(/You've arrived/)).toBeNull();

      await act(async () => seeAt([122.3, 10.8]));
      expect(screen.getByText(/You've arrived/)).toBeInTheDocument();
    });

    it("a traveler who had arrived at the old position can start again", async () => {
      const { correct } = await startRoute();
      await act(async () => seeAt([BEFORE.longitude, BEFORE.latitude]));

      correct({ latitude: 10.8, longitude: 122.3 });

      expect(screen.getByRole("button", { name: "Route from my location" })).toBeInTheDocument();
    });

    it("leaving the page removes the map and stops reading the location", async () => {
      const { unmount } = await startRoute();

      unmount();

      expect(pretend.removed).toBe(1);
      expect(clearWatch).toHaveBeenCalledWith(7);
    });
  });
});

describe("the loading skeleton (ticket 184)", () => {
  it("covers the map until it is ready, and says so to a screen reader", async () => {
    render(<PlaceMap mode="city" tone="destination" name="Mount Talabukon" address="Igbaras" latitude={10.756} longitude={122.215} />);
    await vi.waitFor(() => expect(pretend.handlers.load).toHaveLength(1));
    const skeleton = screen.getByText("Loading the map…").parentElement;

    expect(skeleton).not.toHaveClass("opacity-0");
    expect(screen.getByText("Loading the map")).toHaveAttribute("role", "status");

    act(() => {
      pretend.fire("style.load");
      pretend.fire("load");
    });

    expect(skeleton).toHaveClass("opacity-0");
    expect(screen.queryByText("Loading the map")).toBeNull();
  });
});

describe("a map that cannot start (code review 2026-11-30)", () => {
  async function begin() {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    render(<PlaceMap mode="city" tone="destination" name="Mount Talabukon" address="Igbaras" latitude={10.756} longitude={122.215} />);
    await vi.waitFor(() => expect(pretend.handlers.load).toHaveLength(1));
  }
  const wait = () => act(() => void vi.advanceTimersByTime(20_000));
  const card = () => screen.queryByRole("link", { name: /Get directions/ });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows the address card after 20 seconds, and removes the map", async () => {
    await begin();
    expect(screen.getByText("Loading the map…")).toBeInTheDocument();

    wait();

    expect(screen.queryByText("Loading the map…")).toBeNull();
    expect(card()).toBeInTheDocument();
    expect(screen.getByText("Igbaras")).toBeInTheDocument();
    expect(pretend.removed).toBe(1);
  });

  it("waits longer in a hidden tab, where browsers pause drawing", async () => {
    await begin();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);

    wait();
    expect(card()).toBeNull();

    hidden.mockReturnValue(false);
    wait();
    expect(card()).toBeInTheDocument();
  });

  it("with only its tiles slow, the skeleton goes and the map stays", async () => {
    await begin();
    act(() => pretend.fire("style.load"));

    wait();

    expect(screen.getByText("Loading the map…").parentElement).toHaveClass("opacity-0");
    expect(card()).toBeNull();
    expect(pretend.removed).toBe(0);
  });

  it("does nothing once the map is ready", async () => {
    await begin();
    act(() => {
      pretend.fire("style.load");
      pretend.fire("load");
    });

    wait();

    expect(card()).toBeNull();
    expect(pretend.removed).toBe(0);
  });

  it("gives the page its scrolling back if it was enlarged", async () => {
    await begin();
    fireEvent.click(screen.getAllByRole("button", { name: "Enlarge map" })[0]);
    expect(document.documentElement.style.overflow).toBe("hidden");

    wait();

    expect(document.documentElement.style.overflow).not.toBe("hidden");
  });
});
