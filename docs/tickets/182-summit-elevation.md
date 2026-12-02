# 182 — Summit elevation

**What to build:** The Lakat Iloilo team types a mountain's summit elevation in
/admin, and travelers see it on that mountain's map.

**Blocked by:** 179

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] The database has the new optional elevation: whole numbers from 1 to
      3000 or empty, tested with a local reset; seed mountains have samples
- [x] Anyone can read it with the place; a logged-out visitor and a traveler
      cannot change it, and an admin can
- [x] Add and Edit show "Summit elevation (m)" for Mountains only; it can be
      left empty or cleared, and a wrong value gets a plain message
- [x] Editing another field keeps the saved elevation, and so does changing
      the category
- [x] The mountain's map shows "Summit 1,234 m above sea level" in a glass
      chip with IBM Plex Mono numbers; without a value there is no line
- [x] Nature & Parks and the city view never show it
- [x] An open page follows a change from /admin within a few seconds
- [x] Nothing scrolls sideways at 320, 375, 425, 768, 1024 and 1440 px, and
      every button of ours is at least 44 px
- [x] Works on the live URL: the team enters a real, checked elevation

**Notes:** the team finds the real figures; none are made up.

**Progress (2026-11-30):** built; nothing committed.
- Changed: one new migration (`add_summit_elevation`) and sample values for
  the three seed mountains; the public and admin place endpoints answer the
  elevation, and Add and Edit accept it; the admin box; the map chip.
- **Change (2026-11-30):** on a phone the chip sits right under the map,
  because inside it covered the pin at 320 px. Enlarged, and from 640 px, it
  is inside the map, above the layer buttons.
- Database: every migration and the seed were replayed with a full reset on
  a separate throwaway local database, so the team's local test data was
  not wiped. There, a logged-out visitor and a traveler could not change the
  value, an admin could, and 0 and 3001 were refused. The team's own local
  database got only the new migration, without a reset, so the seed samples
  are not on it.
- Backend: on localhost with the seed file's fake admin: set, left out
  (kept), changed category (kept), cleared, and four wrong values (400);
  no login and a fake login 401.
- Screens, on a production build in Chrome: the chip at 320, 375, 425, 768,
  1024 and 1440 px, covering nothing; none on Nature & Parks, a hotel or a
  mountain without a value; an open page followed a change in about one
  second without rebuilding the map; the admin box and its message; no
  sideways scrolling.
- Mistake: one check overwrote 2554, which the team had entered for Mount
  Banwaon Peak meanwhile. It was put back within a minute.
- Tests: 28 for the backend's checks and saving, 18 for the form, 4 for the
  map (backend 116 unit and 313 API, website 368, all pass).
- **Not checked:** a real phone, the hosted databases, and the live URL.
