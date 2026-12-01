import { aboutHeight, mapPanel } from "@/components/place-map-parts";
import type { HeightReading } from "@/components/use-map-height";
import { cn } from "@/lib/utils";

const figure = "[font-family:var(--font-plex-mono)] font-semibold whitespace-nowrap";

// The place map's elevation chip (moved out of PlaceMap.tsx in the code
// review of 2026-11-30).
//
// Summit elevation (ticket 182): the team's own figure for a mountain, never
// one read from the map. Plain page text, so a new value from /admin never
// rebuilds the map.
//
// Approximate height (ticket 183, terrain view): see use-map-height.ts. It
// needs the terrain, so in 2D it says so instead, and where the browser
// turns the terrain off there is no line (reading is undefined). It is not a
// live region: a screen reader would read every change aloud.
export function MapElevation({
  summit,
  reading,
  ready,
  threeD,
  className,
}: {
  summit?: number | null;
  reading?: HeightReading;
  ready: boolean;
  threeD: boolean;
  className?: string;
}) {
  if (!summit && !reading) return null;
  return (
    <div
      className={cn(
        "glass w-fit rounded-2xl border border-white/25 px-3.5 py-2 text-[13px] leading-snug text-white",
        mapPanel,
        className,
      )}
    >
      {!!summit && (
        <p>
          Summit <span className={figure}>{summit.toLocaleString("en-US")} m</span> above sea level
        </p>
      )}
      {reading && (
        <p>
          {!ready || (threeD && reading.metres === "loading") ? (
            "Wait a moment for the hills to load."
          ) : !threeD ? (
            "Switch to 3D to see heights."
          ) : typeof reading.metres === "number" ? (
            <>
              About <span className={figure}>{aboutHeight(reading.metres)}</span>{" "}
              {reading.centre ? "at the cross (approximate)" : "here (approximate)"}
            </>
          ) : (
            "Point, tap or use arrow keys for heights."
          )}
        </p>
      )}
    </div>
  );
}

// Marks the centre of the map, whose height a keyboard user is reading.
export function MapCentreCross({ at }: { at: { x: number; y: number } }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="pointer-events-none absolute size-6 -translate-1/2 drop-shadow-[0_0_2px_rgb(0_0_0)]"
      style={{ left: at.x, top: at.y }}
      stroke="#fff"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M12 2v8M12 14v8M2 12h8M14 12h8" />
    </svg>
  );
}
