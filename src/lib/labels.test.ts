import { describe, expect, it } from "vitest";
import {
  accommodationTypeLabels,
  builtInLooks,
  categoryChips,
  categoryLabels,
  extraCategories,
  locationLabels,
  renamedCategories,
  sectionTitles,
  travelerTypeLabels,
} from "./labels";
import { SPLASH_ART } from "./splash";

describe("labels", () => {
  it('lists the category chips with "All" first', () => {
    expect(categoryChips[0]).toEqual({ id: "all", label: "All" });
    expect(categoryLabels.mountain).toBe("Mountains");
    expect(categoryLabels.heritage).toBe("Heritage Sites");
  });

  it("names the three kinds of traveler the way sign-up shows them", () => {
    expect(travelerTypeLabels).toEqual({
      local: "Local Ilonggo",
      domestic: "Visitor from PH",
      foreign: "Foreign tourist",
    });
  });

  it("names both locations", () => {
    expect(locationLabels).toEqual({ iloilo_city: "Iloilo City", iloilo_province: "Iloilo Province" });
  });

  it('spells "Condominium" with a hidden break point, so it fits a 320 px phone', () => {
    const label = accommodationTypeLabels.condominium;

    expect(label).toContain("­");
    expect(label.replaceAll("­", "")).toBe("Condominium");
  });
});

describe("renamedCategories", () => {
  it("gives nothing while every built-in category keeps its first name", () => {
    expect(
      renamedCategories([
        { id: "mountain", name: "Mountains" },
        { id: "food", name: "Food" },
      ]),
    ).toEqual({});
  });

  it("gives the new name of a built-in category the team renamed", () => {
    expect(renamedCategories([{ id: "mountain", name: "Bukid kag Bundok" }])).toEqual({
      mountain: "Bukid kag Bundok",
    });
  });

  it("ignores categories the team added (they are not built in)", () => {
    expect(renamedCategories([{ id: "beach", name: "Beaches" }])).toEqual({});
  });

  it("keeps accents and ñ in a new name as they are", () => {
    expect(renamedCategories([{ id: "food", name: "Pagkaon nga Ilonggo – Pancit Molo kag Batchoy ñ" }])).toEqual({
      food: "Pagkaon nga Ilonggo – Pancit Molo kag Batchoy ñ",
    });
  });

  // Ticket 174, change 2026-11-29 (team request): Cultural Sites & Museums
  // is a built-in category, listed right after Heritage Sites, and is not
  // treated as one the team added from the dashboard.
  it("lists Cultural Sites & Museums as a built-in chip right after Heritage Sites", () => {
    const ids = categoryChips.map((chip) => chip.id);

    expect(ids.indexOf("cultural")).toBe(ids.indexOf("heritage") + 1);
    expect(categoryLabels.cultural).toBe("Cultural Sites & Museums");
    expect(sectionTitles.cultural).toBe("Cultural Sites & Museums");
  });

  it("never returns Cultural Sites & Museums among the team's own categories", () => {
    const categories = [
      { id: "cultural", name: "Cultural Sites & Museums", applies_to: "destination" as const, icon: "museum" },
      { id: "beach", name: "Beaches", applies_to: "destination" as const },
    ];
    const destinations = [
      { id: "c1", photo_url: "https://example.com/museum.jpg", category: "cultural" },
      { id: "b1", photo_url: "https://example.com/beach.jpg", category: "beach" },
    ];

    const extras = extraCategories(categories, destinations, []);

    expect(extras.map((extra) => extra.id)).toEqual(["beach"]);
  });

  it("gives the Cultural Sites & Museums card the chosen photo, else its first place's, else the splash art", () => {
    const cultural = { id: "cultural", name: "Cultural Sites & Museums", applies_to: "destination" as const, icon: "museum" };
    const places = [
      { id: "c1", photo_url: null, category: "cultural" },
      { id: "c2", photo_url: "https://example.com/second.jpg", category: "cultural" },
      { id: "c3", photo_url: "https://example.com/third.jpg", category: "cultural" },
    ];

    const firstPlace = builtInLooks([cultural], places, []).cultural;
    const chosen = builtInLooks([{ ...cultural, photo_place_id: "c3" }], places, []).cultural;
    const empty = builtInLooks([cultural], [], []).cultural;

    expect(firstPlace).toEqual({ icon: "museum", imageUrl: "https://example.com/second.jpg" });
    expect(chosen.imageUrl).toBe("https://example.com/third.jpg");
    expect(empty.imageUrl).toBe(SPLASH_ART);
  });

  it("keeps the other built-in cards on their own photo unless the team chose one", () => {
    const heritage = { id: "heritage", name: "Heritage Sites", applies_to: "destination" as const };

    const looks = builtInLooks([heritage], [{ id: "h1", photo_url: "https://example.com/h.jpg", category: "heritage" }], []);

    expect(looks.heritage.imageUrl).toBeUndefined();
  });
});
