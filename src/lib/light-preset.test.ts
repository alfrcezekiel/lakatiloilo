import { describe, expect, it } from "vitest";
import { getLightPreset } from "./light-preset";

// Iloilo City. On 2026-11-30 (Manila time): civil dawn 5:29:09, sunrise
// 5:51:44, sunset 17:24:47, civil dusk 17:47:23. So dawn lasts until
// 6:36:44 and dusk starts at 16:39:47. On 2026-06-21: 5:05:46, 5:28:55,
// 18:14:07, 18:37:16.
const at = (manila: string) => getLightPreset(new Date(`${manila}+08:00`), 10.72, 122.56);

describe("the lighting over Iloilo City", () => {
  it.each([
    ["2026-11-30T03:00:00", "night"],
    ["2026-11-30T06:00:00", "dawn"],
    ["2026-11-30T12:00:00", "day"],
    ["2026-11-30T17:30:00", "dusk"],
    ["2026-11-30T21:00:00", "night"],
  ])("%s is %s", (manila, preset) => {
    expect(at(manila)).toBe(preset);
  });

  it.each([
    ["night to dawn", "2026-11-30T05:28:00", "night", "2026-11-30T05:30:30", "dawn"],
    ["dawn to day", "2026-11-30T06:35:30", "dawn", "2026-11-30T06:38:00", "day"],
    ["day to dusk", "2026-11-30T16:38:30", "day", "2026-11-30T16:41:00", "dusk"],
    ["dusk to night", "2026-11-30T17:46:00", "dusk", "2026-11-30T17:48:30", "night"],
  ])("changes from %s", (_name, before, was, after, is) => {
    expect(at(before)).toBe(was);
    expect(at(after)).toBe(is);
  });

  it("follows the sun through the year, not the clock: 17:50 is dusk in June and night in November", () => {
    expect(at("2026-06-21T17:50:00")).toBe("dusk");
    expect(at("2026-11-30T17:50:00")).toBe("night");
    expect(at("2026-06-21T05:15:00")).toBe("dawn");
    expect(at("2026-11-30T05:15:00")).toBe("night");
  });

  it.each([
    // The date in UTC is still yesterday.
    ["2026-11-30T00:00:00", "night"],
    ["2026-11-30T00:05:00", "night"],
    ["2026-11-30T06:00:00", "dawn"],
    ["2026-11-30T07:30:00", "day"],
    ["2026-11-30T07:59:59", "day"],
    ["2026-11-30T08:00:00", "day"],
    ["2026-11-30T23:59:59", "night"],
    // New Year: the year in UTC is still last year's.
    ["2027-01-01T00:30:00", "night"],
    ["2027-01-01T07:30:00", "day"],
  ])("is right around midnight and before 8 a.m. in Manila: %s is %s", (manila, preset) => {
    expect(at(manila)).toBe(preset);
  });
});
