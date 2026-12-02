import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setAdminCookie } from "@/lib/admin-cookie";
import { saveLogin, useCurrentUser } from "@/lib/login";
import { AdminSignIn } from "./AdminSignIn";
import { API } from "../../../test/mocks/handlers";
import { server } from "../../../test/mocks/server";

// The team's sign-in (tickets 107; a message per box, 2026-11-28). PRETEND
// answers: no real account or password.
const router = { replace: vi.fn(), prefetch: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/admin-cookie", () => ({ setAdminCookie: vi.fn() }));
vi.mock("@/lib/login", () => ({
  freshToken: vi.fn(async () => "pretend"),
  readLogin: vi.fn(() => ({ expires_at: 99 })),
  saveLogin: vi.fn(),
  useCurrentUser: vi.fn(),
}));
const SESSION = { access_token: "pretend-token", refresh_token: "r", expires_at: 123 };

let sent: unknown[];
beforeEach(() => {
  vi.clearAllMocks();
  sent = [];
  vi.mocked(useCurrentUser).mockReturnValue({ user: null, ready: true, fromLogin: null } as ReturnType<typeof useCurrentUser>);
  answer(200, { session: SESSION });
});
const answer = (status: number, body: object) =>
  server.use(
    http.post(`${API}/v1/admin/login`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(body, { status });
    }),
  );

async function signIn(email: string, password: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AdminSignIn />
    </QueryClientProvider>,
  );
  if (email) await userEvent.type(screen.getByLabelText("Email"), email);
  if (password) await userEvent.type(screen.getByLabelText("Password"), password);
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("the team's sign-in", () => {
  it("says which boxes are empty, and sends nothing", async () => {
    await signIn("", "");

    expect(screen.getByText("Please enter your email address.")).toBeInTheDocument();
    expect(screen.getByText("Please enter your password.")).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  it("refuses an email without @ under its box", async () => {
    await signIn("nino", "x");

    expect(screen.getByText("Please enter a valid email address.")).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  it("an admin is saved, gets the cookie and goes to the dashboard", async () => {
    await signIn(" team@example.test ", "pretend password");

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/admin"));
    expect(sent).toEqual([{ email: "team@example.test", password: "pretend password" }]);
    expect(saveLogin).toHaveBeenCalledWith(SESSION);
    expect(setAdminCookie).toHaveBeenCalledWith("pretend-token", 123);
  });

  it.each([
    [403, { message: "x" }, "This sign-in is for the Lakat Iloilo team."],
    [401, { code: "invalid_credentials", message: "x" }, "Wrong email or password."],
    [429, { code: "over_request_rate_limit", message: "x" }, "Too many tries. Please wait a minute and try again."],
    [500, { message: "stack trace" }, "Something went wrong. Please try again."],
    [200, {}, "Something went wrong. Please try again."],
    [400, { code: "password_required", message: "x" }, "Please enter your password."],
  ])("a %i answer (%o) says so and logs nobody in", async (status, body, message) => {
    answer(status, body);

    await signIn("team@example.test", "pretend");

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(saveLogin).not.toHaveBeenCalled();
    expect(setAdminCookie).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
