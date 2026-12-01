import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Accommodation, Destination, FeaturedPlace } from "@/lib/api";
import { ratingKey } from "./CardRating";
import { FeaturedCards } from "./FeaturedCards";

// Ticket 186: the home page's featured cards, in the backend's order.
const base = { address: "Iloilo", photo_url: null, description: "", location_type: "iloilo_city" };
const destination = (id: string, name: string) =>
  ({ ...base, id, name, category: "nature" }) as unknown as Destination;
const stay = (id: string, name: string) => ({ ...base, id, name, type: "hotel" }) as unknown as Accommodation;

const DESTINATIONS = [
  destination("a", "Dinagyang Festival"),
  destination("b", "Bucari Little Baguio"),
  destination("c", "Parke Peñafrancia"),
  // The same id as an accommodation, to prove they are never mixed up.
  destination("x", "Wrong place"),
];
const STAYS = [stay("x", "Balay Ñ"), stay("y", "Hotel Y")];
const pick = (place_type: FeaturedPlace["place_type"], place_id: string, ranked = true): FeaturedPlace => ({
  place_type,
  place_id,
  ranked,
});

const show = (featured: FeaturedPlace[], loading = false) =>
  render(
    <FeaturedCards
      featured={featured}
      destinations={DESTINATIONS}
      accommodations={STAYS}
      ratings={new Map([[ratingKey("accommodation", "x"), { place_type: "accommodation", place_id: "x", average_rating: 4.5, review_count: 2 }]])}
      loading={loading}
    />,
  );

describe("<FeaturedCards>", () => {
  it("shows the places in the backend's order, each opening its own page", () => {
    show([pick("destination", "c"), pick("destination", "b"), pick("accommodation", "x"), pick("accommodation", "y")]);

    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Parke Peñafrancia",
      "Bucari Little Baguio",
      "Balay Ñ",
      "Hotel Y",
    ]);
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "/destinations/c",
      "/destinations/b",
      "/accommodations/x",
      "/accommodations/y",
    ]);
  });

  it('says "Traveler favorite" on a ranked place and "Featured" on one filling a spot', () => {
    show([pick("destination", "c"), pick("accommodation", "y", false)]);

    const [ranked, filler] = screen.getAllByRole("link");
    expect(within(ranked).getByText("Traveler favorite")).toBeInTheDocument();
    expect(within(filler).getByText("Featured")).toBeInTheDocument();
    expect(within(filler).queryByText("Traveler favorite")).not.toBeInTheDocument();
  });

  it("shows an accommodation's own rating", () => {
    show([pick("accommodation", "x")]);
    expect(screen.getByText("Rated 4.5 out of 5 from 2 reviews")).toBeInTheDocument();
  });

  it("chooses no place by name", () => {
    const { container } = show([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("leaves out a place that is not in the loaded lists", () => {
    show([pick("destination", "gone"), pick("destination", "a")]);
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("shows four skeletons and no card while loading", () => {
    const { container } = show([pick("destination", "a")], true);
    expect(container.firstElementChild?.children).toHaveLength(4);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
