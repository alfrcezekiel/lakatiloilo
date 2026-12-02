import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReviewPhotoPicker } from "./ReviewPhotoPicker";

// Small pretend photos, well under 2 MB, so they are kept as they are.
const photo = (name: string) => new File(["pretend photo"], name, { type: "image/jpeg" });

// The picker as the review form uses it: it keeps the chosen files.
function Picker() {
  const [files, setFiles] = useState<File[]>([]);
  return <ReviewPhotoPicker current={[]} onRemoveCurrent={() => {}} files={files} onFilesChange={setFiles} />;
}

const created = URL.createObjectURL;
const revoked = URL.revokeObjectURL;
beforeEach(() => {
  URL.createObjectURL = vi.fn((chosen: Blob) => `blob:${(chosen as File).name}`);
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  URL.createObjectURL = created;
  URL.revokeObjectURL = revoked;
});

// Ticket 177 (team's screenshot, 2026-11-29).
describe("ReviewPhotoPicker", () => {
  it("shows four photos in one row of equal squares, each with its own Remove", async () => {
    const user = userEvent.setup();
    const { container } = render(<Picker />);

    await user.upload(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      ["1.jpg", "2.jpg", "3.jpg", "4.jpg"].map(photo),
    );

    const row = await screen.findByRole("list", { name: "Your photos" });
    expect(row).toHaveClass("grid", "grid-cols-[repeat(4,minmax(0,7rem))]");
    expect(screen.getAllByRole("img")).toHaveLength(4);
    for (const image of screen.getAllByRole("img")) {
      expect(image).toHaveClass("aspect-square", "w-full", "object-cover");
    }
    expect(screen.getByText("4 of 4 photos. Remove one to add another.")).toBeInTheDocument();
    expect(screen.queryByText(/Add more photos/)).not.toBeInTheDocument();
  });

  it("removes the photo whose Remove was pressed, and offers Add more photos again", async () => {
    const user = userEvent.setup();
    const { container } = render(<Picker />);
    await user.upload(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      ["1.jpg", "2.jpg", "3.jpg", "4.jpg"].map(photo),
    );

    await user.click(await screen.findByRole("button", { name: "Remove photo 2" }));

    expect(screen.getAllByRole("img").map((image) => image.getAttribute("alt"))).toEqual([
      "New photo 1, 1.jpg",
      "New photo 2, 3.jpg",
      "New photo 3, 4.jpg",
    ]);
    expect(screen.getByText(/Add more photos/)).toHaveTextContent("(3 of 4)");
  });

  it("keeps each Remove button 44 px tall on phones, with its word from the sm width up", async () => {
    const user = userEvent.setup();
    const { container } = render(<Picker />);
    await user.upload(container.querySelector('input[type="file"]') as HTMLInputElement, [photo("1.jpg")]);

    const remove = await screen.findByRole("button", { name: "Remove photo 1" });

    expect(remove).toHaveClass("h-11", "sm:h-9");
    expect(remove.querySelector("span")).toHaveClass("hidden", "sm:inline");
  });
});
