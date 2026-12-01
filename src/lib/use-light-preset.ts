"use client";

import { useEffect, useState } from "react";
import { getLightPreset, type LightPreset } from "@/lib/light-preset";

const CHECK_EVERY_MS = 60_000;

// The lighting at a place now (ticket 181): checked every minute and when
// the traveler returns to the tab (a browser slows or stops timers in a tab
// left open). React re-renders only when the answer differs. A fixed
// `lighting` is simply that one.
export function useLightPreset(latitude: number, longitude: number, lighting: LightPreset | "auto" = "auto"): LightPreset {
  const [now, setNow] = useState<LightPreset>(() => getLightPreset(new Date(), latitude, longitude));

  useEffect(() => {
    if (lighting !== "auto") return;
    const check = () => setNow(getLightPreset(new Date(), latitude, longitude));
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    // Straight away too: the first answer may be the server's, or the
    // traveler may be back from a fixed lighting.
    const first = setTimeout(check, 0);
    const timer = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [latitude, longitude, lighting]);

  return lighting === "auto" ? now : lighting;
}
