import { Navigation } from "lucide-react";
import { pillButton } from "@/components/ui/button";
import { googleDirectionsUrl } from "@/lib/map-route";
import { cn } from "@/lib/utils";

// Shown instead of the place map without a Mapbox token, without WebGL, or
// when the map cannot start (moved out of PlaceMap.tsx in the code review of
// 2026-11-30).
export function MapAddressCard({
  address,
  latitude,
  longitude,
}: {
  address: string;
  latitude: number;
  longitude: number;
}) {
  return (
    <div className="glass rounded-3xl border border-white/20 bg-white/10 p-6 text-white">
      <p className="font-mono-label text-[11px] text-white/80">Location</p>
      <p className="mt-1.5 text-[15px] font-medium">{address}</p>
      <p className="mt-1 [font-family:var(--font-plex-mono)] text-sm text-white/85">
        {latitude}° N, {longitude}° E
      </p>
      <a
        href={googleDirectionsUrl(latitude, longitude)}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(pillButton({ kind: "main" }), "mt-4")}
      >
        <Navigation aria-hidden="true" />
        Get directions
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}
