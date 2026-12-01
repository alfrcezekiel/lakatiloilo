import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlaceHero } from "./PlaceHero";

// The top of a place page (the 463 px cover of 2026-11-30).
const show = (props: Partial<Parameters<typeof PlaceHero>[0]> = {}) =>
  render(<PlaceHero photoUrl="https://x.test/cover.jpg" name="Mount Banwaon Peak" chips={["Mountains", "Iloilo Province"]} address="Calinog, Iloilo" {...props} />);

describe("the top of a place page", () => {
  it.each([
    ["Mount Banwaon Peak", "Peak"],
    ["Biñan  Señor", "Señor"],
  ])("shows %s whole, its last word in italics", (name, last) => {
    show({ name });

    const title = screen.getByRole("heading", { level: 1 });
    expect(title).toHaveTextContent(name.replace(/\s+/g, " "));
    expect(title.querySelector("em")).toHaveTextContent(last);
  });

  it("keeps a one-word name upright", () => {
    show({ name: "Kabanwahanan" });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Kabanwahanan");
    expect(document.querySelector("h1 em")).toBeNull();
  });

  it("shows the chips, the address and who took the photo", () => {
    show({ photoCredit: { credit_line: "Photo: Juan", licence: "cc0", source_url: "" } });

    for (const text of ["Mountains", "Iloilo Province", "Calinog, Iloilo"]) expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getAllByText("Photo: Juan").length).toBeGreaterThan(0);
  });

  it("opens the cover in the viewer, but not the splash art", () => {
    const { unmount } = show();
    const buttons = screen.getAllByRole("button").length;
    unmount();

    show({ photoUrl: null });

    expect(screen.getAllByRole("button")).toHaveLength(buttons - 1);
  });

  it("links to the other photos only when there are some", () => {
    const { rerender } = show({ photoCount: 3 });
    expect(screen.getByRole("link", { name: "All 3 photos" })).toHaveAttribute("href", "#photos");

    rerender(<PlaceHero photoUrl={null} name="X" chips={[]} address="Y" photoCount={0} />);
    expect(screen.queryByRole("link", { name: /All/ })).toBeNull();
  });
});
