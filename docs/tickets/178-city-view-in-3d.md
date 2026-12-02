# 178 — City view in 3D

**What to build:** Accommodation pages, and destination pages outside Mountains
and Nature & Parks, open the map on a tilted 3D city view with buildings,
trees, landmarks and names, and a coral pin. It is the map already on those
pages, extended, so everything it does today still works. Two layer
buttons, Satellite and Streets, replace the three. Mountains and Nature &
Parks keep today's view until ticket 179.

**Blocked by:** None

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] First, on a production build (not the dev server): the 3D models load
      with no Content-Security-Policy error. 'wasm-unsafe-eval' is added
      only if this shows it is needed, and the result is written here;
      'unsafe-eval' stays out of the live policy
- [x] Whether Iloilo's hotels have 3D buildings is checked and written here
- [x] A hotel and a city destination open tilted, with their place and road
      names, on terrain at true height; phones start with a lower tilt
- [x] A category the team added in /admin opens on the city view
- [x] The place's pin is coral on every place page; the traveler's is blue
- [x] Satellite and Streets switch; the city view starts on Streets, and
      refused satellite still shows Streets with the message
- [x] The popup, route, Car / Walk, traffic, Enlarge, and the address card
      without a token or WebGL work as before; the route and traffic
      survive a layer switch and are easy to see
- [x] The map still loads only once the page has loaded and it is on screen
- [x] Nothing scrolls sideways at 320, 375, 425, 768, 1024 and 1440 px, and
      every button of ours is at least 44 px
- [x] Works on the live URL: the team opens a hotel on a laptop and a phone

**Notes:** the existing map is extended, not replaced (team decision,
2026-11-30). The token in Vercel must be able to load the new styles; only
the local one has been checked.

**Progress (2026-11-30):** built by extending the existing map; nothing
committed. The team confirmed every box but the live URL (2026-11-30).
- **Security policy: no change needed.** On a production build the live
  policy does block WebAssembly (checked with a tiny test module), and
  Mapbox downloads one WebAssembly file, but nothing in Iloilo City uses
  it. At four places (a hotel, the lagoon walk, a Jaro house and a Molo
  gallery) the map was the same with and without 'wasm-unsafe-eval' (no
  visible pixel differed), with no policy error. If Mapbox adds its
  detailed 3D models for Iloilo later, they may need it: check again then.
- **Iloilo has 3D buildings.** The hotel and the three city destinations
  show them, with trees and the Jaro Belfry. Mapbox's detailed landmark
  tiles are empty for Iloilo City (42 of 42 tiles), so buildings are
  plain blocks.
- Changed: city view on Mapbox Standard, tilted 60 degrees (45 on phones),
  real terrain, Satellite and Streets, coral pin that stays solid behind
  buildings, route and traffic lines at full brightness, Recenter returns
  to the tilted view. The controls' glass is darker, because the city map
  is almost white and the labels were too faint. A route is shown flat, so
  the whole of it fits.
- Checked on a production build in Chrome (localhost, pretend location):
  320, 375, 425, 768, 1024 and 1440 px with nothing sideways, our buttons
  at least 44 px and none overlapping each other; live route, Walk,
  traffic, layer switch, Recenter; Enlarge and Escape at 375 px; refused
  satellite (a pretend 429) shows Streets and the message; no WebGL shows
  the address card; a mountain keeps its three layers; no Mapbox request
  before the map is on screen.
- **Not checked:** a real phone, touch gestures, the live URL, the token
  in Vercel, and a real category added in /admin (only a unit test).
- **Seen, not changed:** on narrow phones the place's popup runs under the
  round buttons on the right, and at 320 px one covers the end of Get
  directions. The popup's size and the buttons' places were not changed
  here. Ticket 180 rearranges those controls.
