# 181 — Light that follows the sun

**What to build:** Both views are lit like the real sky over Iloilo: dawn, day,
dusk or night, following the sun without a reload.

**Blocked by:** 178

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] Tests with fixed dates and times for Iloilo City cover dawn, day, dusk
      and night, each change between them, and midnight to 8 a.m. in Manila
      (when the UTC date is still yesterday)
- [x] The map opens in the right lighting, checks every minute and when the
      tab is opened again, and changes only when it differs
- [x] The lighting survives a layer switch
- [x] The route and traffic lines are easy to see in all four, on both layers
- [x] A fixed lighting can be set in the code; automatic is the default
- [x] In development a small switch previews the four; a production build
      does not show it
- [x] Works on the live URL: the lighting matches the sky when the team opens
      it

**Notes:** `suncalc` (free, agreed 2026-11-30) is the only new package.
Mountains are checked too once ticket 179 is done.

**Progress (2026-11-30):** built on the same map; nothing committed.
- Changed: `suncalc` 2.1.4 added (free, with its own types; no new
  setting). A small helper turns a moment and a place into
  dawn, day, dusk or night, always for the day in Manila; the map checks it
  every minute and when the tab is opened again, and changes only when it
  differs. Each style loads already lit, so a layer switch does not flash.
- Times for Iloilo City on 2026-11-30: dawn from 5:29, day from 6:37, dusk
  from 16:40, night from 17:47. In June dusk lasts until 18:37.
- Checked on a production build in Chrome with a pretend clock, the browser
  set to New York time: all four lightings on a mountain and a hotel; a
  layer switch keeps them; route and traffic easy to see in all four, on
  both layers; returning to the tab and one minute passing each change it
  with a single call; no console errors; night at 375 px. The preview
  switch is not in the production build's files; on a dev server it changes
  all four and back to auto on both views.
- Tests: 19 for the sun helper, 5 for the minute and tab checks, 5 for the
  map.
- **Not checked:** the real sky against the map, a real phone, Brave, and
  the live URL.
