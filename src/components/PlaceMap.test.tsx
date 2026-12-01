import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlaceMap } from "./PlaceMap";

// Mapbox's map code is 1.9 MB. Lighthouse 2026-11-27: on a short place page
// it loaded straight away on a phone and failed TBT and LCP. These tests
// check that the map waits for the page to finish loading, and then for the
// map itself to be on screen, with no head start.

const watched: (IntersectionObserverInit | undefined)[] = [];

beforeEach(() => {
  // A pretend token: without one the map shows its address card instead.
  vi.stubEnv("NEXT_PUBLIC_MAPBOX_TOKEN", "pk.test-token");
  watched.length = 0;
  const Pretend = globalThis.IntersectionObserver;
  vi.stubGlobal(
    "IntersectionObserver",
    class extends Pretend {
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        super(callback, options);
        watched.push(options);
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const showMap = (mode: "city" | "terrain" = "city") =>
  render(
    <PlaceMap mode={mode} tone="destination" name="Mount Talabukon" address="Igbaras, Iloilo" latitude={10.756} longitude={122.215} />,
  );

describe("loading the map", () => {
  it("does not start watching for the map until the page has finished loading", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("loading");

    showMap();
    const beforeLoad = watched.length;
    window.dispatchEvent(new Event("load"));

    expect(beforeLoad).toBe(0);
    expect(watched).toHaveLength(1);
  });

  it("loads the map only once it is on screen, with no head start", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");

    showMap();

    expect(watched).toHaveLength(1);
    expect(watched[0]?.rootMargin).toBe("0px");
  });
});

describe("the layer buttons (tickets 178 and 179)", () => {
  it.each([
    ["city", "Streets"],
    ["terrain", "Satellite"],
  ] as const)("the %s view has Satellite and Streets, with %s on", (mode, on) => {
    showMap(mode);

    const buttons = [...screen.getByRole("group", { name: "Map style" }).querySelectorAll("button")];
    expect(buttons.map((b) => b.textContent)).toEqual(["Satellite", "Streets"]);
    expect(buttons.find((b) => b.getAttribute("aria-pressed") === "true")).toHaveTextContent(on);
  });
});

describe("the summit elevation (ticket 182)", () => {
  // Twice in the page, one for phones (under the map) and one for wider
  // screens (inside it); CSS shows one of them, which jsdom does not apply.
  const shown = (text: string) => {
    const chips = screen.getAllByText(/^Summit/);
    expect(chips).toHaveLength(2);
    chips.forEach((chip) => expect(chip).toHaveTextContent(text));
  };
  const showSummit = (summitElevation?: number | null) =>
    render(
      <PlaceMap
        mode="terrain"
        tone="destination"
        name="Mount Talabukon"
        address="Igbaras, Iloilo"
        latitude={10.756}
        longitude={122.215}
        summitElevation={summitElevation}
      />,
    );

  it("shows the team's figure with a thousands comma", () => {
    showSummit(1234);

    shown("Summit 1,234 m above sea level");
  });

  it.each([undefined, null])("shows no line for %s", (value) => {
    showSummit(value);

    expect(screen.queryByText(/Summit/)).toBeNull();
  });

  it("follows a new figure from /admin", () => {
    const { rerender } = showSummit(612);

    rerender(
      <PlaceMap mode="terrain" tone="destination" name="Mount Talabukon" address="Igbaras, Iloilo" latitude={10.756} longitude={122.215} summitElevation={845} />,
    );

    shown("Summit 845 m above sea level");
  });
});
