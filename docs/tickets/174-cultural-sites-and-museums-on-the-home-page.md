# 174 — Cultural Sites & Museums on the home page

**What to build:** Travelers find Iloilo's museums, galleries and
cultural centres in their own category. The home page gains a
**Cultural Sites & Museums** chip right after Heritage Sites, a category
card with a museum icon (a clay jar) and its place count, and a list
section of the same name showing up to 6 places. It is a ninth built-in
category, added by a migration, so it reaches staging and the live site
without anyone typing it in.

**Blocked by:** None

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] A new migration adds the category (id "cultural", name "Cultural
      Sites & Museums", for destinations, icon "museum") and allows
      "museum" as the 17th icon; tested with a local database reset (a
      category with that name under another id is now merged into it,
      see the change of 2026-11-30)
- [x] Row Level Security on place_categories is unchanged: anyone may
      read, only admins may change it
- [x] seed.sql adds 3 fictional cultural sites or museums, for localhost
      and staging only
- [x] The chip narrows the Where to? suggestions to cultural sites and
      museums, like the other chips
- [x] Clicking the card scrolls to the section; the section follows the
      All / Iloilo City / Iloilo Province filter
- [x] The card shows the first place's photo (with no places: see the
      "Built in" box below, which replaced "its card and section are
      hidden" on 2026-11-29)
- [x] A cultural site's detail page says "Cultural Sites & Museums" on
      its chip and tile, and Keep exploring links back to its section
- [x] Nothing scrolls sideways at 320, 375, 768, 1024 and 1440 px
- [x] Built in on the home page (change 2026-11-29): the chip, card and
      section come from the built-in list, once each; with no places the
      card still shows ("0 places", splash art) and the section is hidden
- [x] Works on the live URL: the chip shows, and the card and section
      appear once the team adds places (ticket 175)

**Progress (2026-11-29):** built and checked on localhost; the team
confirmed every box on localhost (2026-11-29) except the live URL.
- Checked (local database, after `npm run db:reset`): the migration
  replays cleanly with all the others; place_categories has a ninth row,
  cultural | Cultural Sites & Museums | destination | museum; the 3
  fictional seed places are in it. Inside `begin; … rollback;`: an icon
  outside the list is still refused (check constraint); when the team
  already has "cultural sites and museums" under another id, the
  migration's insert adds 0 rows.
- No Row Level Security change: the migration only widens the icon
  check and adds one row.
- In the browser (localhost, local data): the chip comes right after
  Heritage Sites and narrows Where to? to the 3 cultural places; the card
  (clay-jar icon, "3 places") comes right after Heritage Sites and before
  Hotels; the "Cultural Sites & Museums" section comes after Heritage
  Sites; with Iloilo Province it shows only Panay Bukid Cultural Centre.
  The seed photos are placeholders, so the card shows the splash art.
- The detail page of Balay Hablon Weaving Museum names the category on
  its chip and tile; Keep exploring links to /#cultural-list.
- Nothing scrolls sideways at 320, 375, 768, 1024 and 1440 px.
- Tests: a new labels test (Cultural Sites & Museums first among the
  added categories, an empty one hidden); frontend 268 tests, backend 87
  unit and 303 API tests pass; typecheck, lint and `npm run build` pass.
- Not checked: anything on staging or the live URL (the migration reaches
  them only through the Deploy workflow after merging); the card with a
  real photo (comes with ticket 175).

**Change (2026-11-29, team request):** Cultural Sites & Museums is a
built-in category in the code, like the other eight, instead of taking
the path for categories the team adds from the dashboard. Its chip, card
heading and list heading are in the built-in lists (right after Heritage
Sites), and the "first among added categories" ordering is gone. Like
every built-in card, its card shows even with no places ("0 places");
its list section hides itself when empty, as all lists do. It has no
licensed photo of its own in the code, so its card shows the photo the
team chose in /admin/categories, else its first place's, else the splash
art. Its database row still comes from the migration, so it is still
listed (and editable) in /admin/categories like the other built-ins.
Checked on localhost: one chip, one card and one section, in order; the
card shows the clay jar, "4 places" (the team had added one) and that
place's photo; /admin/categories says "Its first place's photo" for it
and "Its own photo" for Heritage Sites. New tests cover the built-in
chip, that it is never an added category, and the photo fallbacks. Not
checked in the browser: the card with no places (covered by a test).

**Change (2026-11-30, code review):** since the category became built in,
"if a category with that name already exists, it adds nothing" would have
shown two of them. The migration (not shared yet) now always makes sure
the row "cultural" exists; a lookalike's places, icon and card photo move
to it and the old row goes. Checked in local transactions that were rolled
back: already there, none, same name with its own icon and photo, both
spellings, and both at once: each ends with exactly one category and all
its places. The live site had no such category on 2026-11-30 (GET
/v1/categories).
