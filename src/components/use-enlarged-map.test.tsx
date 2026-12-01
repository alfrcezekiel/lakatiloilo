import { act, fireEvent, render, screen } from "@testing-library/react";
import type { Map as MapboxMap } from "mapbox-gl";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useEnlargedMap } from "./use-enlarged-map";

// The enlarged map acts like a dialog (ticket 160).
const gestures = { cooperative: true };
const pretendMap = {
  getCooperativeGestures: () => gestures.cooperative,
  setCooperativeGestures: (on: boolean) => {
    gestures.cooperative = on;
  },
  dragPan: { disable: vi.fn(), enable: vi.fn() },
  resize: vi.fn(),
} as unknown as MapboxMap;

function Page({ available = true }: { available?: boolean }) {
  const map = useRef<MapboxMap | null>(pretendMap);
  const frame = useRef<HTMLDivElement>(null);
  const { expanded, open, close, toggleButton } = useEnlargedMap(map, frame, available);
  return (
    <>
      <button onClick={(e) => open(e.currentTarget)}>Enlarge</button>
      <div ref={frame} data-expanded={expanded} aria-label="frame" role="group">
        <button ref={toggleButton} onClick={close}>Smaller</button>
        <button disabled>Not now</button>
        <a href="#last">Last</a>
      </div>
    </>
  );
}

const enlarged = () => screen.getByRole("group").dataset.expanded === "true";
const opener = () => screen.getByRole("button", { name: "Enlarge" });
const smaller = () => screen.getByRole("button", { name: "Smaller" });
const last = () => screen.getByRole("link", { name: "Last" });
const key = (name: string, shiftKey = false) => fireEvent.keyDown(document.activeElement ?? document, { key: name, shiftKey });

beforeEach(() => {
  gestures.cooperative = true;
  // jsdom lays nothing out: every element on the page counts as shown.
  vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(document.body);
});
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.style.overflow = "";
});

describe("the enlarged map", () => {
  it("opens with the focus inside, the page still, and one finger moving the map", () => {
    render(<Page />);

    fireEvent.click(opener());

    expect(enlarged()).toBe(true);
    expect(smaller()).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(gestures.cooperative).toBe(false);
  });

  it.each([
    ["Escape", () => key("Escape")],
    ["its button", () => fireEvent.click(smaller())],
  ])("%s closes it and gives everything back", (_what, close) => {
    document.documentElement.style.overflow = "clip";
    render(<Page />);
    fireEvent.click(opener());

    act(() => void close());

    expect(enlarged()).toBe(false);
    expect(opener()).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe("clip");
    expect(gestures.cooperative).toBe(true);
  });

  it("keeps Tab inside, both ways, skipping a disabled button", () => {
    render(<Page />);
    fireEvent.click(opener());

    key("Tab", true);
    expect(last()).toHaveFocus();

    key("Tab");
    expect(smaller()).toHaveFocus();
  });

  it("leaves Tab and Escape alone while it is small", () => {
    render(<Page />);
    opener().focus();

    expect(key("Tab")).toBe(true);
    expect(key("Escape")).toBe(true);
    expect(opener()).toHaveFocus();
  });

  it("closes by itself when there is no map to show any more", () => {
    const { rerender } = render(<Page />);
    fireEvent.click(opener());

    rerender(<Page available={false} />);

    expect(enlarged()).toBe(false);
    expect(document.documentElement.style.overflow).not.toBe("hidden");
  });

  it("leaving the page while it is enlarged lets the next page scroll", () => {
    const { unmount } = render(<Page />);
    fireEvent.click(opener());

    unmount();

    expect(document.documentElement.style.overflow).not.toBe("hidden");
  });
});
