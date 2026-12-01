import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LightPreset } from "./light-preset";
import { useLightPreset } from "./use-light-preset";

const ILOILO = [10.72, 122.56] as const;
const manila = (time: string) => new Date(`2026-11-30T${time}+08:00`);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useLightPreset", () => {
  it("starts with the lighting now, and follows the sun within a minute", () => {
    vi.setSystemTime(manila("17:46:50"));
    const { result } = renderHook(() => useLightPreset(...ILOILO));
    expect(result.current).toBe("dusk");

    act(() => void vi.advanceTimersByTime(60_000));

    expect(result.current).toBe("night");
  });

  it("does not render again while the lighting is the same", () => {
    vi.setSystemTime(manila("12:00:00"));
    let renders = 0;
    renderHook(() => {
      renders += 1;
      return useLightPreset(...ILOILO);
    });
    const before = renders;

    act(() => void vi.advanceTimersByTime(10 * 60_000));

    expect(renders).toBe(before);
  });

  it("checks at once when the traveler returns to the tab", () => {
    vi.setSystemTime(manila("12:00:00"));
    const { result } = renderHook(() => useLightPreset(...ILOILO));
    vi.setSystemTime(manila("20:00:00"));

    act(() => void document.dispatchEvent(new Event("visibilitychange")));

    expect(result.current).toBe("night");
  });

  it("keeps a fixed lighting, and goes back to the sky's with auto", () => {
    vi.setSystemTime(manila("12:00:00"));
    const { result, rerender } = renderHook(({ lighting }) => useLightPreset(...ILOILO, lighting), {
      initialProps: { lighting: "night" as LightPreset | "auto" },
    });
    expect(result.current).toBe("night");

    vi.setSystemTime(manila("17:30:00"));
    rerender({ lighting: "auto" });
    act(() => void vi.advanceTimersByTime(1));

    expect(result.current).toBe("dusk");
  });

  it("stops checking when the map is gone", () => {
    vi.setSystemTime(manila("12:00:00"));
    const { unmount } = renderHook(() => useLightPreset(...ILOILO));

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
