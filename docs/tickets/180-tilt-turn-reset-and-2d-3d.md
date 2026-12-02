# 180 — Tilt, turn, Reset view and 2D / 3D

**What to build:** On both views travelers can turn and tilt the map, see the
direction and tilt on a compass, return to the opening view, and switch
between flat and 3D.

**Blocked by:** 179

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] The compass shows the direction and never tilts; the map tilts up to
      85 degrees
- [x] Reset view (in Recenter's place) returns to the opening camera of that
      view
- [x] 2D is flat with terrain off; 3D brings both back, and a layer switch
      keeps the choice
- [x] The 2D / 3D switch follows the view: Ctrl + drag on a flat map turns
      it to 3D, and tilting back to flat turns it to 2D
- [x] On a phone, in the page: one finger scrolls the page, two move the
      map, three tilt it. Enlarged: one moves it, two tilt it
- [x] Every button works with the keyboard and says its name and state to a
      screen reader
- [x] Reduced motion: Reset view and 2D / 3D change without a glide
- [x] The controls do not cover each other, or the route panel, at 320 px
- [x] Nothing scrolls sideways at 320, 375, 425, 768, 1024 and 1440 px, and
      every button of ours is at least 44 px
- [x] Works on the live URL: the team tries it on a real phone

**Progress (2026-11-30):** built on the same map; nothing committed.
The team confirmed every box but the live URL (2026-11-30).
- Changed: a compass (our own coral and white needle, because Mapbox's grey
  one vanished on the dark glass), Reset view in Recenter's place, and a 3D
  button that is white while 3D is on. 3D off turns the terrain off, looks
  straight down and stops tilting until 3D is on again. Reset view always
  returns to 3D. Pressing either during the opening camera move ends it.
- Phones: the popup no longer runs under the round buttons (seen in 178).
  The pin and popup sit in the middle of the free part of the map, and the
  popup is narrower. The layer buttons stop short of Mapbox's credits
  button. Sideways phones, enlarged: the buttons go in two columns.
- Checked on a production build in Chrome: 320, 375, 425, 768, 1024, 1440
  and 740 x 360 px, a mountain and a hotel with a long name, with and
  without traffic, and enlarged at 375 and 740 px: nothing sideways, our
  buttons at least 44 px, and no control, panel or popup overlapping
  another. Tilt to 85 degrees and turn by mouse; Reset view; 2D kept
  through three layer switches; 3D back by keyboard (Enter, Space); the
  compass by keyboard; reduced motion changes at once. Pretend touches at
  375 px: in the page one finger scrolls the page, two move the map, three
  tilt it; enlarged, one moves it and two tilt it.
- To know: the compass turns north and looks straight down, as Mapbox's
  does, and leaves 3D on. A route is shown flat and north up; Reset view
  returns to the tilted view.
- **Not checked:** a real phone, a screen reader, and the live URL.

**Change (2026-11-30, team request):**
- The compass turns with the map but no longer tilts with it. Pressing it
  now only turns the map north and keeps the tilt (this replaces "looks
  straight down" in the notes above).
- The 3D button follows the view. Tilting a flat map by hand (Ctrl + drag,
  right-button drag, or fingers) turns 3D and the terrain on while the
  traveler is still dragging; a map that ends up flat turns them off. So
  2D no longer blocks tilting. Showing a route is a flat view, so the
  button says 2D then; pressing it tilts the route. Clicking the button
  works as before.
- Also fixed: hovering the zoom buttons and compass put a white box behind
  them (Mapbox's own), against the no-white-hover rule; the icon brightens.
- Checked on a production build in Chrome, a mountain and a hotel: Ctrl +
  drag (3D already on halfway through the drag), right drag, plain drag
  (stays 2D), tilting back to flat, clicks both ways, a quick double click,
  a route, layer switches, Reset view, reduced motion, and pretend touches
  at 375 px in the page and enlarged. 4 new tests.
- **Same day, team report:** the switch still read "3D" on a flat map (only
  its colour changed). It now reads 2D while flat and 3D while tilted,
  however the view got there, and a screen reader hears "2D view, switch
  to 3D".
