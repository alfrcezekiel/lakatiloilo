import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API } from "../../../test/mocks/handlers";
import { server } from "../../../test/mocks/server";
import { kindLabel, useKindName } from "./AdminPlaces";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

// Change 2026-11-29 (team request, ticket 175): the Places list names a
// place's category as the team wrote it, not by its id.
describe("useKindName", () => {
  it("names a category by the name in the categories list, with a pretend backend answer", async () => {
    server.use(
      http.get(`${API}/v1/categories`, () =>
        HttpResponse.json([
          { id: "cultural", name: "Cultural Sites & Museums", applies_to: "destination" },
          { id: "mountain", name: "Peaks & Trails", applies_to: "destination" },
        ]),
      ),
    );

    const { result } = renderHook(() => useKindName(), { wrapper });

    await waitFor(() => expect(result.current("cultural")).toBe("Cultural Sites & Museums"));
    expect(result.current("mountain")).toBe("Peaks & Trails");
  });

  it("falls back to the id made readable when the list cannot be loaded", async () => {
    server.use(http.get(`${API}/v1/categories`, () => new HttpResponse(null, { status: 500 })));

    const { result } = renderHook(() => useKindName(), { wrapper });

    expect(result.current("bed_and_breakfast")).toBe("Bed and breakfast");
    expect(kindLabel("cultural")).toBe("Cultural");
  });
});
