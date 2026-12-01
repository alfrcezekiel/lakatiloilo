import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MapElevation, MapCentreCross } from "./MapElevation";

// The map's elevation chip (tickets 182, 183).
const at = (metres: number | "loading" | null, centre: { x: number; y: number } | null = null) => ({ metres, centre });
const show = (props: Partial<Parameters<typeof MapElevation>[0]>) => {
  const { container } = render(<MapElevation ready threeD {...props} />);
  return [...container.querySelectorAll("p")].map((p) => p.textContent);
};

describe("the elevation chip", () => {
  it("shows both lines for a mountain with a summit", () => {
    expect(show({ summit: 2117, reading: at(560) })).toEqual([
      "Summit 2,117 m above sea level",
      "About 560 m here (approximate)",
    ]);
  });

  it("shows only the height without a summit, and only the summit without a reading", () => {
    expect(show({ reading: at(0) })).toEqual(["About 0 m here (approximate)"]);
    expect(show({ summit: 1 })).toEqual(["Summit 1 m above sea level"]);
  });

  it.each([undefined, null, 0])("is not there with neither (summit %s)", (summit) => {
    expect(show({ summit })).toEqual([]);
    expect(document.querySelector(".glass")).toBeNull();
  });

  it.each([
    ["before the map is ready", { ready: false, reading: at(560) }, "Wait a moment for the hills to load."],
    ["while the terrain loads", { reading: at("loading") }, "Wait a moment for the hills to load."],
    ["in 2D", { threeD: false, reading: at(560) }, "Switch to 3D to see heights."],
    ["in 2D while it loads", { threeD: false, reading: at("loading") }, "Switch to 3D to see heights."],
    ["with no point chosen", { reading: at(null) }, "Point, tap or use arrow keys for heights."],
    ["for the keyboard", { reading: at(560, { x: 1, y: 2 }) }, "About 560 m at the cross (approximate)"],
  ])("says the right thing %s", (_when, props, line) => {
    expect(show(props)).toEqual([line]);
  });

  it("is never read aloud by itself", () => {
    render(<MapElevation ready threeD reading={at(560)} />);

    expect(screen.queryByRole("status")).toBeNull();
    expect(document.querySelector("[aria-live]")).toBeNull();
  });

  it("its cross is only for the eye, where the centre is", () => {
    const { container } = render(<MapCentreCross at={{ x: 150, y: 90 }} />);

    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("svg")).toHaveStyle({ left: "150px", top: "90px" });
  });
});
