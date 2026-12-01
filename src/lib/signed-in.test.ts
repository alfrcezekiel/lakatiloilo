import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// public/signed-in.js runs before the first paint, so a logged-in
// traveler's navbar never blinks (2026-11-29). jsdom has no constructed
// stylesheets, so pretend ones record what the script adds.
const script = readFileSync("public/signed-in.js", "utf8");
const run = () => new Function(script)();
let sheets: { text: string }[];

beforeEach(() => {
  sheets = [];
  vi.stubGlobal("CSSStyleSheet", class {
    text = "";
    replaceSync(text: string) {
      this.text = text;
    }
  });
  Object.defineProperty(document, "adoptedStyleSheets", {
    configurable: true,
    get: () => sheets,
    set: (next) => (sheets = next),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  Reflect.deleteProperty(document, "adoptedStyleSheets");
});

describe("signed-in.js", () => {
  it("shows the icons and hides Log in for a saved login, keeping other sheets", () => {
    localStorage.setItem("lakat-login", JSON.stringify({ access_token: "pretend" }));
    sheets = [{ text: "other" }];

    run();

    expect(sheets).toHaveLength(2);
    expect(sheets[1].text).toMatch(/\.when-signed-in \{ display: flex !important; \}/);
    expect(sheets[1].text).toMatch(/\.when-signed-out \{ display: none !important; \}/);
  });

  it.each([
    ["nobody is logged in", null],
    ["the value is damaged", "{oops"],
    ["it has no token", JSON.stringify({ access_token: 5 })],
    ["it is the word null", "null"],
  ])("does nothing, and never breaks the page, when %s", (_what, saved) => {
    if (saved !== null) localStorage.setItem("lakat-login", saved);

    expect(run).not.toThrow();

    expect(sheets).toHaveLength(0);
  });

  it("never breaks the page when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(run).not.toThrow();
  });

  it("changes nothing in an old browser without constructed stylesheets", () => {
    localStorage.setItem("lakat-login", JSON.stringify({ access_token: "pretend" }));
    Reflect.deleteProperty(document, "adoptedStyleSheets");

    expect(run).not.toThrow();
  });

  it("sends nothing anywhere", () => {
    expect(script).not.toMatch(/fetch|XMLHttpRequest|sendBeacon|WebSocket|\.src\b/);
  });

  it("uses the name the website saves the login under, and the navbar's classes", () => {
    expect(readFileSync("src/lib/login.ts", "utf8")).toContain('"lakat-login"');
    const navbar = readFileSync("src/components/DockNavbar.tsx", "utf8");
    expect(navbar).toContain("when-signed-in");
    expect(navbar).toContain("when-signed-out");
  });
});
