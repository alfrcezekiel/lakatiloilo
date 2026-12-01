import { afterEach, describe, expect, it, vi } from "vitest";
import { aboutHeight, BUTTONS_WIDTH, EXAGGERATION, FIRST_STYLE, introCamera, mapModeFor, openingCamera, popupWidth, roundHeight } from "./place-map-parts";

const screenIs = (phone: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query.includes("max-width") }));

afterEach(() => vi.unstubAllGlobals());

describe("which view a destination gets (ticket 178)", () => {
  it.each(["mountain", "nature"])("%s is terrain", (category) => {
    expect(mapModeFor(category)).toBe("terrain");
  });

  it.each(["food", "walking", "festival", "heritage", "cultural", "a-category-the-team-added"])("%s is city", (category) => {
    expect(mapModeFor(category)).toBe("city");
  });
});

describe("the city view", () => {
  it("starts on Streets, at true height", () => {
    expect(FIRST_STYLE.city).toBe("streets");
    expect(EXAGGERATION.city).toBe(1);
  });

  it("opens tilted, and less on a phone", () => {
    screenIs(false);
    expect(openingCamera("city")).toEqual({ zoom: 16.5, pitch: 60, bearing: -20 });
    screenIs(true);
    expect(openingCamera("city").pitch).toBe(45);
  });
});

describe("the terrain view (ticket 179)", () => {
  it("starts on Satellite, with hills one and a half times as tall", () => {
    expect(FIRST_STYLE.terrain).toBe("satellite");
    expect(EXAGGERATION.terrain).toBe(1.5);
  });

  it("opens tilted about 70 degrees, and less on a phone", () => {
    screenIs(false);
    expect(openingCamera("terrain")).toMatchObject({ zoom: 13, pitch: 70 });
    screenIs(true);
    expect(openingCamera("terrain").pitch).toBe(55);
  });

  it("the camera move starts further out and turned aside", () => {
    screenIs(false);
    expect(introCamera().zoom).toBeLessThan(openingCamera("terrain").zoom);
    expect(introCamera().bearing).not.toBe(openingCamera("terrain").bearing);
  });
});

describe("room for the buttons on a phone (ticket 180)", () => {
  it.each([288, 343, 393])("a popup on a %i px map fits beside them", (width) => {
    // The popup adds 16 px of padding on each side.
    expect(popupWidth(width) + 32).toBeLessThanOrEqual(width - BUTTONS_WIDTH);
  });

  it("keeps its full width on a wider map", () => {
    expect(popupWidth(720)).toBe(230);
  });
});

describe("the approximate height as shown (ticket 183)", () => {
  it.each([
    [563, "560 m"],
    [565, "570 m"],
    [1234.4, "1,230 m"],
    [3, "0 m"],
    // The sea can be a little under zero in Mapbox's data.
    [-4, "0 m"],
    [-30, "0 m"],
  ])("%d metres reads %s", (metres, text) => {
    expect(aboutHeight(roundHeight(metres))).toBe(text);
  });
});
