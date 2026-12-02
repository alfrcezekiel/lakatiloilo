import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlaceCategoryWithCount } from "@/lib/api";
import { freshToken } from "@/lib/login";
import { AddCategory } from "./AddCategory";
import { CategoryRow } from "./AdminCategoryRow";
import { API } from "../../../test/mocks/handlers";
import { server } from "../../../test/mocks/server";

// Add, Edit and Delete a category (tickets 116, 141, 142, 175; split into
// their own files 2026-11-30). Pretend backend and login.
vi.mock("@/lib/login", () => ({ freshToken: vi.fn(), readLogin: vi.fn(() => ({ access_token: "pretend-token" })) }));

const BEACHES: PlaceCategoryWithCount = { id: "beaches", name: "Beaches", applies_to: "destination", icon: "waves", photo_place_id: null, place_count: 0 };
const CULTURAL: PlaceCategoryWithCount = { id: "cultural", name: "Cultural Sites & Museums", applies_to: "destination", icon: null, photo_place_id: null, place_count: 2 };
const PLACE = { id: "museum-1", type: "destination", kind: "cultural", name: "Museo Señor", photo_url: "https://x.test/m.jpg" };

let sent: { method: string; path: string; body: unknown }[];
let refuse: { status: number; message: string } | null;
beforeEach(() => {
  sent = [];
  refuse = null;
  vi.mocked(freshToken).mockResolvedValue("pretend-token");
  const take = (answer: (body: Record<string, unknown>, id: string) => object, status = 200) =>
    async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
      const body = request.method === "DELETE" ? null : ((await request.json()) as Record<string, unknown>);
      sent.push({ method: request.method, path: new URL(request.url).pathname, body });
      expect(request.headers.get("authorization")).toBe("Bearer pretend-token");
      if (refuse) return HttpResponse.json({ message: refuse.message }, { status: refuse.status });
      return HttpResponse.json(answer(body ?? {}, String(params.id)), { status });
    };
  server.use(
    http.get(`${API}/v1/admin/places`, () => HttpResponse.json([PLACE, { ...PLACE, id: "no-photo", photo_url: null }, { ...PLACE, id: "other", kind: "beaches" }])),
    http.post(`${API}/v1/admin/categories`, take((body) => ({ ...BEACHES, ...body }), 201)),
    http.patch(`${API}/v1/admin/categories/:id`, take((body, id) => ({ ...(id === "cultural" ? CULTURAL : BEACHES), ...body }))),
    http.delete(`${API}/v1/admin/categories/:id`, take((_b, id) => ({ id, message: '"Beaches" was deleted.' }))),
  );
});

const draw = (what: (onDone: (message: string) => void) => React.ReactNode) => {
  const onDone = vi.fn();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{what(onDone)}</QueryClientProvider>);
  return onDone;
};
const row = (category: PlaceCategoryWithCount) => draw((onDone) => <ul><CategoryRow category={category} onDone={onDone} /></ul>);
const press = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));

describe("Add a category", () => {
  const add = () => draw((onDone) => <AddCategory onDone={onDone} />);

  it("sends the tidied name and what it is for, then empties the box", async () => {
    const onDone = add();

    await userEvent.type(screen.getByLabelText("Name"), "  Señor Resorts ");
    await userEvent.selectOptions(screen.getByLabelText("For"), "accommodation");
    await press("Add");

    await waitFor(() => expect(onDone).toHaveBeenCalledWith('"Señor Resorts" was added. Give a place this kind and it shows on the site.'));
    expect(sent[0].body).toEqual({ name: "Señor Resorts", applies_to: "accommodation" });
    expect(screen.getByLabelText("Name")).toHaveValue("");
  });

  it.each(["", "B", "b".repeat(31)])("refuses %j under the box and sends nothing", async (name) => {
    add();

    if (name) await userEvent.type(screen.getByLabelText("Name"), name);
    await press("Add");

    expect(screen.getByRole("alert")).toHaveTextContent("Please write a name of 2 to 30 characters.");
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(sent).toEqual([]);
  });

  it("says why the backend refused it, and keeps what was typed", async () => {
    refuse = { status: 409, message: "That name is already used." };
    const onDone = add();

    await userEvent.type(screen.getByLabelText("Name"), "Beaches");
    await press("Add");

    expect(await screen.findByRole("alert")).toHaveTextContent("That name is already used.");
    expect(screen.getByLabelText("Name")).toHaveValue("Beaches");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("asks to log in again when the login is gone", async () => {
    vi.mocked(freshToken).mockResolvedValue(null);
    add();

    await userEvent.type(screen.getByLabelText("Name"), "Beaches");
    await press("Add");

    expect(await screen.findByRole("alert")).toHaveTextContent("Please log in again, then try again.");
    expect(sent).toEqual([]);
  });
});

describe("Edit a category", () => {
  it("sends only what changed", async () => {
    const onDone = row(CULTURAL);

    await press("Edit Cultural Sites & Museums");
    await userEvent.click(screen.getByRole("radio", { name: /Museum/ }));
    await press("Save");

    await waitFor(() => expect(onDone).toHaveBeenCalledWith('"Cultural Sites & Museums" saved. The site shows the change.'));
    expect(sent).toEqual([{ method: "PATCH", path: "/api/v1/admin/categories/cultural", body: { icon: "museum" } }]);
  });

  it("goes back to the default icon with null", async () => {
    row(BEACHES);

    await press("Edit Beaches");
    await userEvent.click(screen.getByRole("radio", { name: /Default/ }));
    await press("Save");

    await waitFor(() => expect(sent[0]?.body).toEqual({ icon: null }));
  });

  it("offers the photos of its own places only, those that have one", async () => {
    row(CULTURAL);

    await press("Edit Cultural Sites & Museums");
    const photos = await waitFor(() => {
      const radios = screen.getAllByRole("radio").filter((r) => r.getAttribute("name")?.endsWith("-photo"));
      expect(radios).toHaveLength(2);
      return radios;
    });
    expect(photos.map((r) => (r as HTMLInputElement).value)).toEqual(["", "museum-1"]);

    await userEvent.click(photos[1]);
    await press("Save");
    await waitFor(() => expect(sent[0]?.body).toEqual({ photo_place_id: "museum-1" }));
  });

  it("saves nothing when nothing changed, and Escape cancels; the focus goes back to Edit", async () => {
    row(BEACHES);

    await press("Edit Beaches");
    await press("Save");
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit Beaches" })).toHaveFocus());

    await press("Edit Beaches");
    await userEvent.type(screen.getByLabelText("New name"), " and Coves{Escape}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit Beaches" })).toHaveFocus());

    await press("Edit Beaches");
    expect(screen.getByLabelText("New name")).toHaveValue("Beaches");
    expect(sent).toEqual([]);
  });

  it("refuses a name that is too short", async () => {
    row(BEACHES);

    await press("Edit Beaches");
    await userEvent.clear(screen.getByLabelText("New name"));
    await press("Save");

    expect(screen.getByText("Please write a name of 2 to 30 characters.")).toBeInTheDocument();
    expect(sent).toEqual([]);
  });
});

describe("Delete a category", () => {
  it("asks first, and Cancel deletes nothing", async () => {
    row(BEACHES);

    await press("Delete Beaches");
    expect(sent).toEqual([]);
    await press("Cancel");

    expect(screen.getByRole("button", { name: "Delete Beaches" })).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  it("deletes after Yes, delete", async () => {
    const onDone = row(BEACHES);

    await press("Delete Beaches");
    await press("Yes, delete");

    await waitFor(() => expect(onDone).toHaveBeenCalledWith('"Beaches" was deleted.'));
    expect(sent[0]).toMatchObject({ method: "DELETE", path: "/api/v1/admin/categories/beaches" });
  });

  it("cannot be deleted while places use it", () => {
    row(CULTURAL);

    expect(screen.getByText("Used by 2 places")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Delete/ })).toBeNull();
  });

  it("says why the backend refused", async () => {
    refuse = { status: 409, message: "Some places still use it." };
    row(BEACHES);

    await press("Delete Beaches");
    await press("Yes, delete");

    expect(await within(screen.getByRole("listitem")).findByText("Some places still use it.")).toBeInTheDocument();
  });
});
