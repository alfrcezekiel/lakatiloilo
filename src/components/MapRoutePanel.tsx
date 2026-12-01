import { Route, X } from "lucide-react";
import { mapPanel, type RouteState } from "@/components/place-map-parts";
import { formatDistance, formatDuration, PROFILE_LABEL, type RouteProfile } from "@/lib/map-route";
import { cn } from "@/lib/utils";

// The place map's route panel, top left (ticket 159; moved out of
// PlaceMap.tsx in the code review of 2026-11-30). use-map-route.ts does the
// work; this only shows it.
export function MapRoutePanel({
  route,
  name,
  onStart,
  onSwitch,
  onClear,
}: {
  route: RouteState;
  name: string;
  onStart: (profile: RouteProfile) => void;
  onSwitch: (profile: RouteProfile) => void;
  onClear: () => void;
}) {
  const busy = route.status === "locating" || route.status === "loading";
  const chosen = route.status === "shown" || busy ? route.profile : "driving";
  const pill =
    "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-wait disabled:opacity-80";

  return (
    <div className={cn("glass w-full rounded-3xl border border-white/25 p-1.5 text-white", mapPanel)}>
      {route.status === "arrived" ? (
        <div className="flex items-center gap-1">
          <p role="status" className="flex-1 px-3 py-2 text-[13px] font-semibold">
            You&apos;ve arrived at {name}.
          </p>
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear the route"
            className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X aria-hidden="true" className="size-4.5" />
          </button>
        </div>
      ) : route.status === "shown" || busy ? (
        <>
          <div className="flex items-center gap-1">
            <div role="group" aria-label="Travel by" className="grid flex-1 grid-cols-2 gap-1">
              {(Object.keys(PROFILE_LABEL) as RouteProfile[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={chosen === p}
                  disabled={busy}
                  onClick={() => onSwitch(p)}
                  className={cn(pill, chosen === p ? "bg-white text-slate-900" : "text-white/80 hover:text-white")}
                >
                  {PROFILE_LABEL[p]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClear}
              aria-label="Stop and clear the route"
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X aria-hidden="true" className="size-4.5" />
            </button>
          </div>
          {/* The numbers change every few seconds while live, so they
              are not a live region (a screen reader would repeat them);
              the sr-only status below only announces each new stage. */}
          <p className="flex items-center gap-2 px-3 pt-1.5 pb-2 text-[13px]">
            {route.status === "shown" ? (
              <>
                <span className="inline-flex items-center gap-1.5 font-semibold text-green-300">
                  <span aria-hidden="true" className="size-2 rounded-full bg-green-400 motion-safe:animate-pulse" />
                  Live
                </span>
                <span>
                  <span className="font-semibold">{formatDuration(route.duration)}</span>
                  {" · "}
                  {formatDistance(route.distance)}
                  {route.profile === "driving" ? " by car" : " on foot"}
                </span>
              </>
            ) : route.status === "locating" ? (
              "Finding your location…"
            ) : route.retrying ? (
              "Finding the way to the new spot…"
            ) : (
              "Finding the route…"
            )}
          </p>
          <p role="status" className="sr-only">
            {route.status === "shown"
              ? `Live route shown, ${route.profile === "driving" ? "by car" : "on foot"}. It follows you as you move.`
              : route.status === "locating"
                ? "Finding your location"
                : route.retrying
                  ? "The place moved. Finding the way to the new spot"
                  : "Finding the route"}
          </p>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => onStart("driving")}
            aria-describedby="route-privacy"
            className={cn(pill, "w-full bg-white text-slate-900 hover:bg-white/90")}
          >
            <Route aria-hidden="true" className="size-4" />
            Route from my location
          </button>
          {route.status === "error" && (
            <p role="status" className="px-3 pt-2 pb-1.5 text-[13px] leading-snug">
              {route.message}
            </p>
          )}
        </>
      )}
    </div>
  );
}
