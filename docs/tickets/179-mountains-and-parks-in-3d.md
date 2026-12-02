# 179 — Mountains and parks in 3D

**What to build:** Mountain and Nature & Parks pages open the same map on a
tilted 3D satellite view that shows the real slopes, with one short camera
move around the place.

**Blocked by:** 178

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] A mountain and a nature park open on satellite with 3D terrain, height
      exaggerated 1.5 times (a setting in the code), tilted about 70
      degrees and less on phones
- [x] The camera makes one short move, then the popup opens; a traveler who
      touches the map during the move takes over
- [x] With reduced motion on, nothing moves by itself
- [x] Switching to Streets and back keeps the 3D terrain
- [x] Refused satellite shows Streets, still with terrain
- [x] The popup, route, traffic and Enlarge work on this view too
- [x] Nothing scrolls sideways at 320, 375, 425, 768, 1024 and 1440 px, and
      every button of ours is at least 44 px
- [x] Works on the live URL: the team opens a real mountain

**Progress (2026-11-30):** built on the same map; nothing committed.
The team confirmed every box but the live URL (2026-11-30; in Brave, with
fingerprinting protection switched off for localhost).
- Changed: Mountains and Nature & Parks open on Satellite over 3D terrain,
  1.5 times as tall, tilted 70 degrees (55 on phones), with a 3.5-second
  camera move and then the popup. Both views now share the same two layers,
  so the three old layers are gone.
- **Found and decided while building:** a press during the move opened the
  popup and the same click closed it again. So a traveler who takes over
  gets no popup by itself; pressing the pin opens it.
- Checked on a production build in Chrome (localhost, pretend location): a
  mountain and a nature park; no policy error; 320, 375, 425, 768, 1024 and
  1440 px with nothing sideways, our buttons at least 44 px and none
  overlapping each other; the popup opens after the move; a click (laptop)
  and a tap (375 px) stop it; a route started from the keyboard during the
  move shows without the popup; route and traffic kept through Streets and
  back; Enlarge and Escape; refused satellite (a pretend 429) shows Streets
  on both views; reduced motion opens on the final view; a hotel still
  opens on the 3D city.
- The seed mountains are made up and sit on gentle ground. With the page
  pointed at the steep Mount Madja-as (a test only, nothing saved), the
  ridges show clearly.
- Traffic has no data in some remote areas: Mapbox answers 404 for those
  tiles, which shows in the console and is harmless.
- Tests: 4 for the camera move (pretend Mapbox) and more for the two views.
  All 300 frontend tests, typecheck and the build pass.
- **Not checked:** a real phone, the live URL, a real Iloilo mountain, and
  how smooth the move is on a slow phone.

**Change (2026-11-30, team report):** the team saw flat ground in Brave.
- Root cause: Mapbox reads the heights from image pixels. Brave's
  fingerprinting protection changes those pixels a little, so Mapbox turns
  the terrain off (its own console warning says so). Chrome does not do
  this, which is why the first checks missed it.
- Proved in the team's Brave with a temporary profile on a production
  build: protection on, heights 0 everywhere; off for the site, 91 to
  492 m around Mount Banwaon.
- Changed: the terrain view shows a note under the map that says why and
  how to allow it. Nothing works around the setting. The city view's 3D
  buildings do not depend on it.
- Checked: the note shows in Brave with protection on and not with it off;
  320 to 1440 px (pretend protection in Chrome) with nothing sideways.
  3 new tests.
- The elevation in ticket 183 uses the same heights, so it needs the same
  note.
