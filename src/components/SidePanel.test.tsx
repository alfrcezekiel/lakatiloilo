import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KeepExploring, PanelFact, SidePanel } from "./SidePanel";

// A place page's side panel (moved to its own file 2026-11-30).
describe("the side panel", () => {
  it("has its actions as links: a new tab only for another site", () => {
    render(
      <SidePanel
        eyebrow="Plan"
        title="Where to find it"
        primary={{ label: "Get directions", href: "https://maps.test", icon: null, external: true }}
        secondary={{ label: "Call", href: "tel:+63", icon: null }}
      >
        <PanelFact label="Address">Jaro</PanelFact>
      </SidePanel>,
    );

    expect(screen.getByRole("link", { name: "Get directions (opens in a new tab)" })).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Call" })).not.toHaveAttribute("target");
  });

  it("lists its facts as a description list with nothing else directly in a group (WCAG 1.3.1)", () => {
    const { container } = render(
      <SidePanel eyebrow="Plan" title="T">
        <PanelFact label="Coordinates" copy="10.7, 122.5" mono>10.7° N</PanelFact>
      </SidePanel>,
    );

    const group = container.querySelector("dl > div");
    expect([...(group?.children ?? [])].map((e) => e.tagName)).toEqual(["DT", "DD", "DD"]);
    expect(screen.getByRole("button", { name: "Copy coordinates" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keep exploring lists every link with its hint", () => {
    render(<KeepExploring links={[{ label: "More: Mountains", hint: "Like this one", href: "/#mountain-list" }, { label: "Stay", hint: "Hotels", href: "/#stay" }]} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("link", { name: /More: Mountains.*Like this one/ })).toHaveAttribute("href", "/#mountain-list");
  });
});
