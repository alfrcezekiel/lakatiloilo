# 184 — One map per visit and the final check

**What to build:** The map is made once while a place page is open and follows
the team's corrections without reloading, with a glass skeleton while it
loads. Then the whole round is checked on the live site.

**Blocked by:** 178, 179, 180, 181, 182, 183

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] When the team changes the name, address or position in /admin, the open
      page's camera, pin and popup follow without a new map
- [x] A route in progress is not lost when the name or address changes; when
      the position changes, the route goes to the new position
- [x] Leaving the page removes the map and stops reading the location
- [x] A glass skeleton shows until the map is ready, without the page moving
- [x] Lint, typecheck, all tests and the build pass
- [x] A place page's loading is measured on localhost and compared with the
      2026-11-27 Lighthouse report
- [x] Nothing scrolls sideways at 320, 375, 425, 768, 1024 and 1440 px, and
      every button of ours is at least 44 px
- [x] Works on the live URL: every line of the spec's 3D maps checklist is
      confirmed by the team

**Progress (2026-11-30):** built on the same map; nothing committed.
- Changed: the place's details no longer rebuild the map. A correction moves
  the pin and camera and rewrites the popup; a route goes to a new position
  from where the traveler is, and a name or address leaves it alone. A
  traveler who had arrived at the old position can start a route again.
  A change of category to the other view still starts a fresh map.
- Glass skeleton with "Loading the map…" until the map is ready.
- Also: the layer buttons sit above Mapbox's logo on wide screens too. They
  covered it from 640 px, and Mapbox asks for it to stay visible.
- Checked on a production build in Chrome, correcting a food place through
  the local backend and restoring it: name and address, then position (pin
  within 1 px of the centre), then both with a live route on. Same map
  throughout, one billed map session for the visit, and the route went to
  each new position. Leaving removed the map and stopped reading the
  location. Skeleton at 375 and 1280 px on a slowed Mapbox: the page did
  not move. Logo, popup, buttons (44 px) and no sideways scrolling at 320,
  375, 425, 768, 1024 and 1440 px, on a mountain and a long-named hotel; no
  console errors.
- Loading (Lighthouse, place page, local production build, Mount Talabukon):

  | | Perf. | LCP | CLS | TBT | Speed Index |
  |---|---|---|---|---|---|
  | 2026-11-27, phone | 83 | 4.54 s | 0 | 137 ms | 2.00 s |
  | 2026-11-30, phone, run 1 | 83 | 4.37 s | 0 | 149 ms | 0.91 s |
  | 2026-11-30, phone, run 2 | 84 | 4.22 s | 0 | 157 ms | 0.91 s |
  | 2026-11-30, laptop | 98 | 1.09 s | 0 | 0 ms | not noted |

  No worse. Phone LCP and Performance still miss the pass marks, as the team
  accepted on 2026-11-27. The map loads only when scrolled to, so this is
  the page without the map.
- Tests: 11 new (website 396, backend 116 unit and 313 API, all pass);
  lint 0 errors, typecheck and build pass. One lint warning remains, in
  `public/signed-in.js`, which this round did not change.
- Playwright flows (107, laptop and phone, in a throwaway copy): as written
  they open places that exist only on the hosted database. Pointed at a seed
  place: 91 passed, 6 skipped, 10 failed, none on a map. Six of the ten
  passed once they searched for a seed place (one failed once, then passed
  alone). Four still fail: two search tests that list hosted places by name,
  and two that expect an old log-in message. The tests were not changed.
- **Not checked:** a real phone, Brave, and the live URL.

**Change (2026-11-30, team request): all nine code review findings fixed.**
- A map that cannot start within 20 seconds shows the address card; slow
  tiles only take the skeleton away. A hidden tab is given more time.
- When the place moves and the new route cannot be fetched, the location is
  still followed and the route is asked for again every 15 seconds.
- The map file went from 1,350 to about 780 lines, in eight smaller files.
- The Playwright tests use seed places on the local database and refuse
  staging and production. All pass: 101 passed, 6 skipped (laptop-only).
- Also: the map test file is renamed, comments are tidied, and the README
  says what to run after a pull.
- Checked on a local production build in Chrome: Mapbox answering 500 and
  not reachable, the keyboard height and cross, a route with Walk, a layer
  switch and arriving, Enlarge, and the six widths on a mountain, a park and
  a long-named hotel; no console errors. The route retry is checked with
  pretend answers only.
- **Not checked:** a real phone, Brave, and the live URL.
