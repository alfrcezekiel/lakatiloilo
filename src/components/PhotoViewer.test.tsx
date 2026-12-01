import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { PhotoViewer, type ViewerPhoto } from "./PhotoViewer";

// The photo viewer shared by a place's gallery and a review's photos
// (2026-11-28). Opening it and its arrows are also tested from
// ReviewPhoto.test.tsx; here: focus, the ends, and closing.
const photos = [1, 2, 3].map((n) => ({ id: `p${n}`, url: `https://x.test/${n}.jpg`, alt: `Photo ${n}` }));

function show(list: ViewerPhoto[] = photos, start = 0) {
  const dialogRef = createRef<HTMLDialogElement>();
  const moves = vi.fn();
  function Page() {
    const [index, setIndex] = useState(start);
    return (
      <PhotoViewer
        dialogRef={dialogRef}
        label="Photos of Mount Peñas"
        photos={list}
        index={index}
        onIndexChange={(next) => {
          moves(next);
          setIndex(next);
        }}
        caption={(photo, i) => <p>{`${i}: ${photo.id}`}</p>}
      />
    );
  }
  const view = render(<Page />);
  const close = vi.fn();
  if (dialogRef.current) {
    dialogRef.current.setAttribute("open", "");
    dialogRef.current.close = close;
  }
  return { ...view, close, moves };
}
const next = () => screen.queryByRole("button", { name: "Next photo" });
const previous = () => screen.queryByRole("button", { name: "Previous photo" });

describe("the photo viewer", () => {
  it("has a name, and reads out which photo is shown", () => {
    show();

    expect(screen.getByRole("dialog", { name: "Photos of Mount Peñas" })).toBeInTheDocument();
    expect(screen.getByText("1 of 3")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("0: p1")).toBeInTheDocument();
  });

  it("moves the focus to the other arrow when the focused one goes", async () => {
    show(photos, 1);

    next()?.focus();
    await userEvent.keyboard("{Enter}");
    expect(next()).toBeNull();
    expect(previous()).toHaveFocus();

    await userEvent.keyboard("{Enter}{Enter}");
    expect(previous()).toBeNull();
    expect(next()).toHaveFocus();
  });

  it("the arrow keys stop at both ends", () => {
    const { moves } = show();
    const dialog = screen.getByRole("dialog");

    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    for (let i = 0; i < 5; i++) fireEvent.keyDown(dialog, { key: "ArrowRight" });

    expect(moves.mock.calls.flat()).toEqual([1, 2]);
  });

  it("stays inside the list when a photo was removed meanwhile", () => {
    show(photos.slice(0, 2), 5);

    expect(screen.getByRole("img", { name: "Photo 2" })).toBeInTheDocument();
    expect(screen.getByText("2 of 2")).toBeInTheDocument();
  });

  it("shows nothing at all with no photos", () => {
    const { container } = show([]);

    expect(container).toBeEmptyDOMElement();
  });

  it("closes from Close and the dark area, not from the photo", () => {
    const { close } = show();

    fireEvent.click(screen.getByRole("img"));
    expect(close).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("dialog"));
    expect(close).toHaveBeenCalledTimes(2);
  });
});
