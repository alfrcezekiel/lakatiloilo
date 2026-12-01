import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { API } from "../../test/mocks/handlers";
import { server } from "../../test/mocks/server";
import { useCurrentUser } from "./login";

// A pretend login token: only its middle part (the details) is read here,
// and it is never sent to a real backend.
const part = (value: object) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const pretendToken = (claims: object) => `${part({ alg: "none" })}.${part(claims)}.pretend`;

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

afterEach(() => localStorage.clear());

// Navbar fix 2026-11-29: the bell and profile icon blinked on refresh,
// because nothing could show until the backend said who was logged in.
describe("useCurrentUser while the backend is still answering", () => {
  it("offers the traveler from the saved login at once, with a pretend backend answer", async () => {
    const token = pretendToken({
      sub: "traveler-1",
      email: "lia@example.com",
      user_metadata: { display_name: "Lia" },
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    localStorage.setItem(
      "lakat-login",
      JSON.stringify({ access_token: token, refresh_token: "pretend", expires_at: Math.floor(Date.now() / 1000) + 3600 }),
    );
    server.use(
      http.get(`${API}/v1/auth/me`, async () => {
        await delay(200);
        return HttpResponse.json({ id: "traveler-1", email: "lia@example.com", display_name: "Lia M.", traveler_type: "local", is_admin: false });
      }),
    );

    const { result } = renderHook(() => useCurrentUser(), { wrapper });

    expect(result.current.ready).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.fromLogin).toMatchObject({ id: "traveler-1", display_name: "Lia" });

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.user).toMatchObject({ display_name: "Lia M.", is_admin: false });
    expect(result.current.fromLogin).toBeNull();
  });

  it("reads a name with ñ correctly from the saved login (code review 2026-11-30)", () => {
    const token = pretendToken({ sub: "traveler-2", email: "n@example.com", user_metadata: { display_name: "Niña Peñaflor" } });
    localStorage.setItem(
      "lakat-login",
      JSON.stringify({ access_token: token, refresh_token: "pretend", expires_at: Math.floor(Date.now() / 1000) + 3600 }),
    );
    server.use(http.get(`${API}/v1/auth/me`, () => delay("infinite")));

    const { result } = renderHook(() => useCurrentUser(), { wrapper });

    expect(result.current.fromLogin?.display_name).toBe("Niña Peñaflor");
  });

  it("offers nothing when nobody is logged in", () => {
    const { result } = renderHook(() => useCurrentUser(), { wrapper });

    expect(result.current).toEqual({ user: null, ready: true, fromLogin: null });
  });
});
