import { Maximize2, Minimize2, TrafficCone } from "lucide-react";
import type { RefObject } from "react";
import { mapPanel } from "@/components/place-map-parts";
import { cn } from "@/lib/utils";

const roundButton =
  "glass inline-flex size-11 cursor-pointer items-center justify-center rounded-2xl border border-white/25 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-wait disabled:opacity-60";

// The place map's round buttons, under Mapbox's zoom and compass (moved out
// of PlaceMap.tsx in the code review of 2026-11-30). Two columns on a screen
// too short for one (an enlarged map on a phone held sideways).
export function MapButtons({
  ready,
  threeD,
  traffic,
  expanded,
  toggleButton,
  onReset,
  onToggle3D,
  onToggleTraffic,
  onEnlarge,
  onSmaller,
}: {
  ready: boolean;
  threeD: boolean;
  traffic: boolean;
  expanded: boolean;
  toggleButton: RefObject<HTMLButtonElement | null>;
  onReset: () => void;
  onToggle3D: () => void;
  onToggleTraffic: () => void;
  onEnlarge: (from: HTMLElement) => void;
  onSmaller: () => void;
}) {
  return (
    <div className="absolute top-[158px] right-2.5 grid gap-2 [@media(max-height:480px)]:grid-cols-2">
      <button
        type="button"
        onClick={onReset}
        disabled={!ready}
        aria-label="Reset view"
        title="Reset view"
        className={cn(roundButton, "text-white", mapPanel)}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
      </button>

      <button
        type="button"
        // Says the view shown now, and what a press does: no aria-pressed,
        // which a changing name would contradict.
        aria-label={threeD ? "3D view, switch to 2D" : "2D view, switch to 3D"}
        title={threeD ? "Show the map flat (2D)" : "Show the map in 3D"}
        onClick={onToggle3D}
        disabled={!ready}
        className={cn(roundButton, "text-[13px] font-semibold", threeD ? "bg-white text-slate-900" : cn("text-white", mapPanel))}
      >
        {threeD ? "3D" : "2D"}
      </button>

      <button
        type="button"
        aria-pressed={traffic}
        aria-label="Live traffic"
        title="Live traffic"
        onClick={onToggleTraffic}
        disabled={!ready}
        className={cn(roundButton, traffic ? "bg-white text-slate-900" : cn("text-white", mapPanel))}
      >
        <TrafficCone aria-hidden="true" className="size-4.5" />
      </button>

      {/* Enlarge / make smaller (tablets and phones; stays while enlarged). */}
      <button
        ref={toggleButton}
        type="button"
        onClick={(event) => (expanded ? onSmaller() : onEnlarge(event.currentTarget))}
        aria-label={expanded ? "Make the map smaller" : "Enlarge map"}
        title={expanded ? "Make the map smaller" : "Enlarge map"}
        className={cn(roundButton, expanded ? "bg-white text-slate-900" : cn("text-white", mapPanel, "lg:hidden"))}
      >
        {expanded ? <Minimize2 aria-hidden="true" className="size-4.5" /> : <Maximize2 aria-hidden="true" className="size-4.5" />}
      </button>
    </div>
  );
}
