# 175 — Cultural sites in the admin dashboard

**What to build:** The Lakat Iloilo team can add real museums and
cultural sites straight away. /admin/categories lists Cultural Sites &
Museums as a built-in category with its place count, the icon picker
offers the new "Museum" icon, and the place form's Category list on
/admin/places includes it.

**Blocked by:** 174

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] /admin/categories shows Cultural Sites & Museums with how many
      places use it; it can be renamed and given another icon or card
      photo
- [x] Deleting it while places use it is refused with the plain message
- [x] The icon picker has "Museum" as its 17th icon, and the backend
      accepts it
- [x] The Add and Edit place forms list Cultural Sites & Museums as a
      category
- [x] The Places list names each place's category or kind as the team
      wrote it ("Destination · Cultural Sites & Museums"), and searching
      "museums" finds the cultural places (change 2026-11-29)
- [x] An admin adds a cultural site, and the home page shows it in the
      new section within a few seconds, without a reload
- [x] Works on the live URL: the team adds at least 3 real cultural sites
      or museums, each with its photo and credits

**Progress (2026-11-29):** built and checked on localhost; the team
confirmed every box on localhost (2026-11-29). The live URL box waits
until it is merged and deployed.
- Changed: Cultural Sites & Museums has the clay jar as its own icon, so
  choosing "Default" in /admin/categories keeps it (it showed a pin
  before). Its photo choice says "Its first place's photo", because only
  the first eight built-in categories have a photo of their own. The
  backend's and the picker's 17th icon, "Museum", came with ticket 174.
- Checked in the browser (localhost, signed in as the local seed admin):
  /admin/categories lists it first under Destination categories, "Used
  by 3 places", "In use"; Edit shows Museum selected among 17 icons and
  the first place's photo option. Saving Default and then Museum both
  worked ("saved. The site shows the change."), and the local database
  showed no icon, then "museum".
- The Add a place form's Category list includes Cultural Sites &
  Museums.
- Refusals: deleting it while places use it is refused by the database
  ("Some places still use it.", inside `begin; … rollback;`); PATCH and
  DELETE on /v1/admin/categories/cultural with no login answer 401
  (curl).
- Live update: with the home page open, a cultural place added to the
  local database appeared in the section within about 1 second, without a
  reload; it was deleted again afterwards.
- Tests, lint and `npm run build` pass.
- Not checked: saving a whole new place through the form with a photo
  upload (the team's step), anything on staging or the live URL.
- **Change (2026-11-29, team request):** the /admin/places list names a
  place's category or kind as the team wrote it ("Destination · Cultural
  Sites & Museums", "Accommodation · Hotels") instead of by its id
  ("Cultural", "Hotel"), and a renamed one shows its new name. Searching
  the list finds a place by that name too ("museums"). The panel shown
  after adding a place uses the same name. Checked on localhost: every
  row shows the name, "museums" finds the 3 cultural places, nothing
  scrolls sideways at 320 px; a new test covers the name and the
  fallback to the id when the list cannot load.

