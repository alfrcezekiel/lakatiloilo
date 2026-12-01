import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CoverPhotoZoom } from "./CoverPhotoZoom";

// jsdom has no real dialog: showModal only marks it open here.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  vi.spyOn(HTMLDialogElement.prototype, "showModal");
});

const URL_ORIGINAL = "https://storage.example.test/place-photos/destination/p1/cover.webp";

// Team request 2026-11-30: the place cover photo opens in the photo viewer.
describe("CoverPhotoZoom", () => {
  it("opens the cover photo, as uploaded, in the viewer with its credit line", () => {
    const { container } = render(
      <CoverPhotoZoom
        photoUrl={URL_ORIGINAL}
        placeName="Balay Hablon"
        credit={{ credit_line: "Photo: Lia / Wikimedia Commons, CC BY-SA 4.0", licence: "cc_by_sa_4", source_url: "https://commons.example.test/lia" }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cover photo of Balay Hablon, open larger" }));

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(container.querySelector("dialog img")).toHaveAttribute("src", URL_ORIGINAL);
    expect(container.querySelector("dialog img")).toHaveAttribute("alt", "Cover photo of Balay Hablon");
    const credit = screen.getByRole("link", { name: /Photo: Lia/, hidden: true });
    expect(credit).toHaveAttribute("href", "https://commons.example.test/lia");
  });

  it("shows one photo: no arrows and no count", () => {
    render(<CoverPhotoZoom photoUrl={URL_ORIGINAL} placeName="Balay Hablon" />);

    expect(screen.queryByRole("button", { name: /(Next|Previous) photo/, hidden: true })).toBeNull();
    expect(screen.queryByText(/1 of 1/)).toBeNull();
  });
});
