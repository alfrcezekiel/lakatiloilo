import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PhotoCreditLink } from "./PhotoCreditLink";

describe("a photo's credit line", () => {
  it("links to the original photo, in a new tab, and says so", () => {
    render(<PhotoCreditLink credit={{ credit_line: "Photo: Riyan0721", source_url: "https://commons.wikimedia.org/x" }} />);

    const link = screen.getByRole("link", { name: "Photo: Riyan0721 (opens the original photo in a new tab)" });
    expect(link).toHaveAttribute("href", "https://commons.wikimedia.org/x");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("is plain text without an address, and typed HTML stays text", () => {
    const { container } = render(<PhotoCreditLink credit={{ credit_line: "<b>Niño</b>", source_url: "" }} />);

    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("<b>Niño</b>")).toBeInTheDocument();
    expect(container.querySelector("b")).toBeNull();
  });
});
