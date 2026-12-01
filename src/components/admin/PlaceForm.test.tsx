import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminPlaceDetails } from "@/lib/api";
import { freshToken } from "@/lib/login";
import { PlaceForm } from "./PlaceForm";
import { API } from "../../../test/mocks/handlers";
import { server } from "../../../test/mocks/server";

// Ticket 182: "Summit elevation (m)" on the place form, against a pretend
// backend. The login is pretend too: freshToken() answers a made-up token.
vi.mock("@/lib/login", () => ({ freshToken: vi.fn(), readLogin: vi.fn(() => null) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/admin/places" }));

const CATEGORIES = [
  { id: "mountain", name: "Mountains", applies_to: "destination" },
  { id: "nature", name: "Nature & Parks", applies_to: "destination" },
];
const PLACE: AdminPlaceDetails = {
  id: "p1",
  type: "destination",
  name: "Mount Pretend",
  description: "A pretend hike.",
  address: "Igbaras, Iloilo",
  phone: null,
  email: null,
  kind: "mountain",
  location_type: "iloilo_province",
  latitude: 10.756,
  longitude: 122.215,
  summit_elevation_m: 1234,
  photo_url: null,
  updated_at: "2026-11-30T10:00:00Z",
  credits: null,
};

let sent: Record<string, unknown> | undefined;
beforeEach(() => {
  sent = undefined;
  vi.mocked(freshToken).mockResolvedValue("pretend-token");
  server.use(
    http.get(`${API}/v1/categories`, () => HttpResponse.json(CATEGORIES)),
    http.patch(`${API}/v1/admin/places/destination/p1`, async ({ request }) => {
      sent = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json({ ...PLACE, ...sent });
    }),
  );
});

const show = (place?: AdminPlaceDetails) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PlaceForm place={place} />
    </QueryClientProvider>,
  );
const box = () => screen.queryByLabelText("Summit elevation (m)");
const save = () => screen.getByRole("button", { name: "Save" });

describe("summit elevation on the place form (ticket 182)", () => {
  it("shows the saved one for a mountain, and saves a new one", async () => {
    const user = userEvent.setup();
    show(PLACE);
    expect(box()).toHaveValue("1234");

    await user.clear(box()!);
    await user.type(box()!, "987");
    await user.click(save());

    await screen.findByText(/^Saved\./);
    expect(sent?.summit_elevation_m).toBe("987");
  });

  it("can be cleared", async () => {
    const user = userEvent.setup();
    show(PLACE);

    await user.clear(box()!);
    await user.click(save());

    await screen.findByText(/^Saved\./);
    expect(sent?.summit_elevation_m).toBe("");
  });

  it("is not shown for another category, and is left out so the saved one is kept", async () => {
    const user = userEvent.setup();
    show(PLACE);
    await screen.findByRole("option", { name: "Nature & Parks" });

    await user.selectOptions(screen.getByLabelText("Category"), "nature");
    expect(box()).toBeNull();
    await user.click(save());

    await screen.findByText(/^Saved\./);
    expect(sent?.kind).toBe("nature");
    expect(sent).not.toHaveProperty("summit_elevation_m");
  });

  it("says what is wrong and sends nothing", async () => {
    const user = userEvent.setup();
    show(PLACE);

    await user.clear(box()!);
    await user.type(box()!, "9999");
    await user.click(save());

    expect(screen.getByText("Please write a whole number from 1 to 3000, or leave it empty.")).toBeInTheDocument();
    expect(box()).toHaveFocus();
    expect(sent).toBeUndefined();
  });

  it("appears on Add only once Mountains is chosen, and never for an accommodation", async () => {
    const user = userEvent.setup();
    show();
    await screen.findByRole("option", { name: "Mountains" });
    expect(box()).toBeNull();

    await user.selectOptions(screen.getByLabelText("Category"), "mountain");
    expect(box()).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Accommodation" }));
    expect(box()).toBeNull();
  });
});
