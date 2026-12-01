import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { MapButtons } from "./MapButtons";

// The map's round buttons (tickets 160, 180).
const show = (props: Partial<Parameters<typeof MapButtons>[0]> = {}) => {
  const on = { onReset: vi.fn(), onToggle3D: vi.fn(), onToggleTraffic: vi.fn(), onEnlarge: vi.fn(), onSmaller: vi.fn() };
  render(
    <MapButtons ready threeD traffic={false} expanded={false} toggleButton={createRef<HTMLButtonElement>()} {...on} {...props} />,
  );
  return on;
};
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

describe("the round buttons", () => {
  it("each does its own thing", async () => {
    const on = show();

    await press("Reset view");
    await press("3D view, switch to 2D");
    await press("Live traffic");
    await press("Enlarge map");

    for (const name of ["onReset", "onToggle3D", "onToggleTraffic", "onEnlarge"] as const) {
      expect(on[name]).toHaveBeenCalledOnce();
    }
    expect(on.onEnlarge).toHaveBeenCalledWith(screen.getByRole("button", { name: "Enlarge map" }));
    expect(on.onSmaller).not.toHaveBeenCalled();
  });

  it("the 3D button says the view shown now", () => {
    show({ threeD: false });

    expect(screen.getByRole("button", { name: "2D view, switch to 3D" })).toHaveTextContent("2D");
  });

  it("traffic says whether it is on", () => {
    show({ traffic: true });

    expect(screen.getByRole("button", { name: "Live traffic" })).toHaveAttribute("aria-pressed", "true");
  });

  it("wait for the map, except Enlarge", () => {
    show({ ready: false });

    expect(screen.getAllByRole("button").map((b) => (b as HTMLButtonElement).disabled)).toEqual([true, true, true, false]);
  });

  it("enlarged, the last one makes the map smaller", async () => {
    const { onSmaller, onEnlarge } = show({ expanded: true });

    await press("Make the map smaller");

    expect(onSmaller).toHaveBeenCalledOnce();
    expect(onEnlarge).not.toHaveBeenCalled();
  });
});
