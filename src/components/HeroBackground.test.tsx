import { existsSync } from "node:fs";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeroBackground } from "./HeroBackground";

// The aerial photo behind the hero and the log-in pages (2026-11-30).
describe("the background photo", () => {
  it("gives phones held upright their own small copy, and has every file it names", () => {
    const { container } = render(<HeroBackground />);

    const [portrait] = container.querySelectorAll("source");
    expect(portrait.media).toBe("(max-width: 639px) and (orientation: portrait)");
    expect(portrait.getAttribute("srcset")).toBe("/iloilo-river-aerial-portrait.webp");
    const files = [...container.querySelectorAll("source, img")].flatMap((e) =>
      [e.getAttribute("srcset"), e.getAttribute("src")].flatMap((v) => v?.split(",").map((part) => part.trim().split(" ")[0]) ?? []),
    );
    expect(files.length).toBeGreaterThan(3);
    for (const file of files) expect(existsSync(`public${file}`), file).toBe(true);
  });

  it("is decoration: a screen reader skips it", () => {
    const { container } = render(<HeroBackground />);

    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });
});
