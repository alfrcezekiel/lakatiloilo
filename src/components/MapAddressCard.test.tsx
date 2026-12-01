import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MapAddressCard } from "./MapAddressCard";

describe("the card shown instead of the map", () => {
  it("has the address, the position and Get directions in a new tab", () => {
    render(<MapAddressCard address="Barangay Peñafrancia, Jaro, Iloilo City" latitude={10.72} longitude={122.56} />);

    expect(screen.getByText("Barangay Peñafrancia, Jaro, Iloilo City")).toBeInTheDocument();
    expect(screen.getByText("10.72° N, 122.56° E")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Get directions (opens in a new tab)" });
    expect(decodeURIComponent(link.getAttribute("href") ?? "")).toContain("10.72,122.56");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
