import { getTimes } from "suncalc";

// The map's lighting from the sun's real position (3D maps round, ticket
// 181): what the sky over a place looks like at a given moment, as one of
// the four lightings of Mapbox's Standard styles.

export const LIGHT_PRESETS = ["dawn", "day", "dusk", "night"] as const;
export type LightPreset = (typeof LIGHT_PRESETS)[number];

const MINUTE = 60_000;
// How long after sunrise it still looks like dawn, and how long before
// sunset it starts to look like dusk.
const GOLDEN = 45 * MINUTE;
// Iloilo is 8 hours ahead of UTC all year (no daylight saving). With it,
// SunCalc answers for the day in Manila, also from midnight to 8 a.m., when
// the date in UTC is still yesterday.
const MANILA_OFFSET = 8 * 60;

export function getLightPreset(date: Date, latitude: number, longitude: number): LightPreset {
  // dawn and dusk are civil: the sun 6 degrees below the horizon.
  const { dawn, sunrise, sunset, dusk } = getTimes(date, latitude, longitude, 0, MANILA_OFFSET);
  // Only near the poles is one of them missing; a bright map is the safe one.
  if (!dawn || !sunrise || !sunset || !dusk) return "day";
  const now = date.getTime();
  if (now < dawn.getTime() || now >= dusk.getTime()) return "night";
  if (now < sunrise.getTime() + GOLDEN) return "dawn";
  if (now >= sunset.getTime() - GOLDEN) return "dusk";
  return "day";
}
