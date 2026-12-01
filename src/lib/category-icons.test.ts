import { readFileSync, readdirSync } from "node:fs";
import { Amphora, BedDouble, MapPin, Waves } from "lucide-react";
import { describe, expect, it } from "vitest";
import { CATEGORY_ICONS, iconFor } from "./category-icons";
import { categoryLabels } from "./labels";

// The category cards' icons (ticket 142; the clay jar of tickets 174, 175).
describe("a category's icon", () => {
  it("is the one the team chose, before the built-in one", () => {
    expect(iconFor("cultural", "waves", "destination")).toBe(Waves);
  });

  it("is the clay jar for Cultural Sites & Museums by default", () => {
    expect(iconFor("cultural", null, "destination")).toBe(Amphora);
    expect(iconFor("anything", "museum", "destination")).toBe(Amphora);
  });

  it.each([null, undefined, "", "an-icon-we-do-not-know"])("falls back to a pin or a bed (%s)", (chosen) => {
    expect(iconFor("surf_spots", chosen, "destination")).toBe(MapPin);
    expect(iconFor("hostel", chosen, "accommodation")).toBe(BedDouble);
  });

  it("every built-in category has its own, not the fallback", () => {
    for (const id of Object.keys(categoryLabels).filter((id) => id !== "all")) {
      expect([MapPin, BedDouble], id).not.toContain(iconFor(id, null, "destination"));
    }
  });

  it("the picker offers exactly the icons the database allows", () => {
    const folder = "supabase/migrations";
    const rules = readdirSync(folder)
      .sort()
      .map((file) => /constraint place_categories_icon_check check \(([\s\S]*?)\]\)/.exec(readFileSync(`${folder}/${file}`, "utf8"))?.[1])
      .filter((rule) => rule !== undefined);

    const allowed = [...(rules.at(-1) ?? "").matchAll(/'([a-z]+)'/g)].map(([, icon]) => icon);

    expect(allowed.sort()).toEqual(CATEGORY_ICONS.map(({ id }) => id as string).sort());
  });
});
