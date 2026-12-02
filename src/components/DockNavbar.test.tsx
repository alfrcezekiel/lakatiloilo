import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { logOut, useCurrentUser } from "@/lib/login";
import { DockNavbar } from "./DockNavbar";

// The navbar never blinks on a refresh (2026-11-29). The login is pretend.
vi.mock("@/lib/login", async (original) => ({
  ...(await original<typeof import("@/lib/login")>()),
  useCurrentUser: vi.fn(),
  logOut: vi.fn(),
}));
// Their own lists are tested elsewhere and ask the backend.
vi.mock("@/components/NotificationsBell", () => ({
  NotificationsBell: () => <button>Bell</button>,
  PhoneNotifications: () => <button>Notifications</button>,
}));
vi.mock("@/components/ProfileMenu", () => ({ ProfileMenu: ({ user }: { user: { id: string } }) => <button>{`Profile ${user.id}`}</button> }));

type Login = ReturnType<typeof useCurrentUser>;
const TRAVELER = { id: "t1", email: "nino@example.test", display_name: "Niño Peñaflor" } as NonNullable<Login["user"]>;
const login = (state: Partial<Login>) =>
  vi.mocked(useCurrentUser).mockReturnValue({ user: null, ready: true, fromLogin: null, ...state } as Login);

beforeEach(() => vi.clearAllMocks());

describe("the navbar", () => {
  it("before the login is checked, has Log in and hidden stand-in icons", () => {
    login({ ready: false });

    const { container } = render(<DockNavbar />);

    expect(screen.getByRole("link", { name: "Log in" }).parentElement).toHaveClass("when-signed-out");
    const standIns = container.querySelector(".when-signed-in");
    expect(standIns).toHaveAttribute("aria-hidden", "true");
    expect(standIns).toHaveStyle({ display: "none" });
    expect(standIns?.querySelector("button, a")).toBeNull();
  });

  it("shows the icons at once from the saved login, without waiting for the backend", () => {
    login({ ready: false, fromLogin: TRAVELER });

    render(<DockNavbar />);

    expect(screen.getByRole("button", { name: "Bell" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Log in" })).toBeNull();
  });

  it("then uses the backend's answer", () => {
    login({ user: { ...TRAVELER, id: "from-backend" }, fromLogin: TRAVELER });

    render(<DockNavbar />);

    expect(screen.getByRole("button", { name: "Profile from-backend" })).toBeInTheDocument();
  });

  it("a logged-out visitor sees Log in only", () => {
    login({});

    const { container } = render(<DockNavbar />);

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("button", { name: "Bell" })).toBeNull();
    expect(container.querySelector(".when-signed-in")).toBeNull();
  });

  it("the phone menu has the traveler's name, profile and log out, and Escape closes it", async () => {
    login({ user: TRAVELER });
    render(<DockNavbar />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(await screen.findByText("Niño Peñaflor")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My profile" })).toHaveAttribute("href", "/travelers/t1");

    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("link", { name: "My profile" })).toBeNull());
  });

  it("logging out from the phone menu logs out on this device", async () => {
    login({ user: TRAVELER });
    render(<DockNavbar />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));

    fireEvent.click(await screen.findByRole("button", { name: "Log out" }));

    expect(logOut).toHaveBeenCalledOnce();
  });
});
