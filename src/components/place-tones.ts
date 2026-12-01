// The colours and the glass look shared by the place pages' building blocks
// (PlaceDetail, PlaceHero, SidePanel; split in the code review of
// 2026-11-30).

export type Tone = "accommodation" | "destination";

// The page background; the soft glow behind the body that gives the glass
// something to blur; and the dark glass tint of the nav and tabs. Ticket 161 (2026-11-22, team request): both kinds of
// page are teal; accommodations were blue/indigo. "tone" stays, because the
// pages still differ in their words ("Your stay", "Plan your visit").
const teal = {
  page: "bg-linear-to-br from-teal-950 via-teal-800 to-emerald-700",
  glow: "bg-teal-300/20",
  bar: "bg-teal-950/55",
};
export const tones: Record<Tone, { page: string; glow: string; bar: string }> = {
  accommodation: teal,
  destination: teal,
};

// "Glass": see-through white with a blur behind it.
export const glassPill =
  "inline-flex items-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md";
