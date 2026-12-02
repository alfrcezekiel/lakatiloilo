# 183 — Approximate height anywhere

**What to build:** On the mountain and park maps, travelers see the approximate
height of the point under the mouse or the last tap.

**Blocked by:** 180, 182

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] "About 560 m here (approximate)" follows the mouse, about ten times a
      second at most, and a tap on a phone
- [x] It is the real height, not the exaggerated one
- [x] In 2D, or before the terrain has loaded, it says what to do instead of
      showing a number
- [x] Where the browser's fingerprinting protection turns the terrain off
      (Brave), it shows no number (ticket 179's note says why)
- [x] With a summit value both lines show; without one, and in Nature &
      Parks, only this line does
- [x] A screen reader does not read every change aloud
- [x] The chip does not cover the controls or the route panel
- [x] Nothing scrolls sideways at 320, 375, 425, 768, 1024 and 1440 px, and
      every button of ours is at least 44 px
- [x] Works on the live URL: the team tries a laptop and a phone

**Notes:** first to move to LATER if the session runs short.

**Progress (2026-11-30):** built on the same map; nothing committed.
- Changed: the chip has a height line on mountains and parks. It follows the
  mouse or the last tap, rounded to 10 m, and is kept when the layer changes.
  In 2D: "Switch to 3D to see heights."; while loading: "Wait a moment for
  the hills to load."; with no point chosen, or for the sky: "Point at or tap
  the map for its height." Over the sea it says 0 m.
- Also: the popup's Get directions is now 44 px (it was 40), and the chip no
  longer stretches the Satellite / Streets buttons on wide screens.
- Checked on a production build in Chrome: four points against Mapbox's raw
  height data, within 16 m; ten readings a second while the mouse moved;
  sky (camera tilted to 84 degrees), 2D, back to 3D, layer switch, leaving
  the map; a park and mountain (height line), a hotel (none); taps in the
  page and enlarged; the chip covers no control, route panel, popup or pin,
  nothing scrolls sideways and every button of ours is at least 44 px at
  320, 375, 425, 768, 1024 and 1440 px; no console errors. The button
  stretch was fixed afterwards and checked on the dev server.
- Tests: 17 new (website 385, all pass). Brave's flat terrain is tested with
  a pretend refusal only.
- **Not checked:** a real phone (Chrome's touch emulation only), Brave, and
  the live URL.

**Change (2026-11-30, team request after the code review):** the keyboard
works too: arrow, + and − keys read the height at the map's centre, marked
with a small cross, until the map loses the focus or the mouse takes over.
The height is kept rounded, so the map redraws only when the number changes.
