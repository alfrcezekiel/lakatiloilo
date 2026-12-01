import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MapRoutePanel } from "./MapRoutePanel";
import type { RouteState } from "./place-map-parts";

// The map's route panel, state by state (tickets 159, 184).
const show = (route: RouteState) => {
  const on = { onStart: vi.fn(), onSwitch: vi.fn(), onClear: vi.fn() };
  render(<MapRoutePanel route={route} name="Mount Peñas" {...on} />);
  return on;
};
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("the route panel", () => {
  it("offers the route, by car first, and says what it does with the location", async () => {
    const { onStart } = show({ status: "idle" });

    await userEvent.click(button("Route from my location"));

    expect(onStart).toHaveBeenCalledWith("driving");
    expect(button("Route from my location")).toHaveAttribute("aria-describedby", "route-privacy");
  });

  it("shows why it failed, and still offers the route", () => {
    show({ status: "error", message: "We couldn't load the route right now. Please try again." });

    expect(screen.getByRole("status")).toHaveTextContent("We couldn't load the route right now.");
    expect(button("Route from my location")).toBeEnabled();
  });

  it.each([
    [{ status: "locating", profile: "driving" }, "Finding your location…", "Finding your location"],
    [{ status: "loading", profile: "driving", retrying: false }, "Finding the route…", "Finding the route"],
    [
      { status: "loading", profile: "driving", retrying: true },
      "Finding the way to the new spot…",
      "The place moved. Finding the way to the new spot",
    ],
  ] as [RouteState, string, string][])("while busy (%o) it says so, and ✕ still works", async (route, seen, heard) => {
    const { onClear } = show(route);

    expect(screen.getByText(seen)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(heard);
    expect(button("Car")).toBeDisabled();

    await userEvent.click(button("Stop and clear the route"));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("shows the live time and distance, and switches to walking", async () => {
    const { onSwitch } = show({ status: "shown", profile: "driving", distance: 4300, duration: 720 });

    expect(screen.getByText("Live")).toBeInTheDocument();
    expect(screen.getByText("12 min").parentElement).toHaveTextContent("12 min · 4.3 km by car");
    expect(button("Car")).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(button("Walk"));
    expect(onSwitch).toHaveBeenCalledWith("walking");
  });

  it("does not read the changing numbers aloud", () => {
    show({ status: "shown", profile: "walking", distance: 900, duration: 600 });

    expect(screen.getByRole("status")).toHaveTextContent("Live route shown, on foot. It follows you as you move.");
    expect(screen.getByText("10 min").closest("[role=status], [aria-live]")).toBeNull();
  });

  it("says the traveler arrived, by the place's name", async () => {
    const { onClear } = show({ status: "arrived" });

    expect(screen.getByRole("status")).toHaveTextContent("You've arrived at Mount Peñas.");
    await userEvent.click(button("Clear the route"));
    expect(onClear).toHaveBeenCalledOnce();
  });
});
