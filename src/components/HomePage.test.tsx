import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Destination } from "@/lib/api";
import { HomePage, type HomePlaces } from "./HomePage";

// Ticket 186: the home page hands the ranking to the featured cards. The
// navbar, the search bar and live updates need a browser or a login, so they
// are left out here.
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/realtime", () => ({ useTableChanges: vi.fn() }));
vi.mock("@/components/DockNavbar", () => ({ DockNavbar: () => null }));
vi.mock("@/components/SearchBar", () => ({ SearchBar: () => null }));

const park = (id: string, name: string) =>
  ({ id, name, address: "Iloilo", photo_url: null, description: "", category: "nature", location_type: "iloilo_city" }) as unknown as Destination;

const answer = (changes: Partial<HomePlaces> = {}): HomePlaces => ({
  destinations: [park("a", "Parke Peñafrancia"), park("b", "Parke B")],
  accommodations: [],
  ratings: [],
  categories: null,
  faqs: null,
  featured: [{ place_type: "destination", place_id: "a", ranked: true }],
  failed: false,
  ...changes,
});
const badge = () => screen.findByText("Traveler favorite");

describe("<HomePage> featured cards", () => {
  it("shows the ranking the server sent", async () => {
    render(<HomePage places={Promise.resolve(answer())} />);
    expect((await badge()).closest("a")).toHaveAttribute("href", "/destinations/a");
  });

  it("re-ranks when fresh places arrive", async () => {
    const { rerender } = render(<HomePage places={Promise.resolve(answer())} />);
    await badge();

    rerender(
      <HomePage places={Promise.resolve(answer({ featured: [{ place_type: "destination", place_id: "b", ranked: true }] }))} />,
    );

    await vi.waitFor(() =>
      expect(screen.getByText("Traveler favorite").closest("a")).toHaveAttribute("href", "/destinations/b"),
    );
  });

  it("keeps the cards when the ranking fails on a live refresh", async () => {
    const { rerender } = render(<HomePage places={Promise.resolve(answer())} />);
    await badge();

    // The refresh did arrive: it brings a renamed place.
    rerender(
      <HomePage places={Promise.resolve(answer({ featured: null, destinations: [park("a", "Bag-ong Ngalan")] }))} />,
    );

    expect((await screen.findAllByText("Bag-ong Ngalan")).length).toBeGreaterThan(0);
    expect(screen.getByText("Traveler favorite")).toBeInTheDocument();
  });

  it("works without the cards when the ranking fails to load", async () => {
    render(<HomePage places={Promise.resolve(answer({ featured: null }))} />);

    expect(await screen.findByText("Parke Peñafrancia")).toBeInTheDocument();
    expect(screen.queryByText("Traveler favorite")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
