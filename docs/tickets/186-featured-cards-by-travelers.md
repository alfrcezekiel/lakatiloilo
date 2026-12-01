# 186 — Featured cards by travelers

**What to build:** The home page's featured cards show the backend's ranked
destinations and accommodations instead of two places chosen by name.

**Blocked by:** 185

**Status:** checked by the team on localhost (2026-12-01); the live URL is checked in ticket 187

- [x] Up to 2 destinations and 2 accommodations show, in the backend's order,
      and each opens its own page
- [x] "Traveler favorite" on ranked places, "Featured" on places filling a spot
- [x] No place is chosen by name in the code any more
- [x] Four skeleton cards show while loading, the same size as the real ones
- [x] With fewer places, fewer cards show; with none, the section is hidden
- [x] If the ranking fails to load, the rest of the page works; a live refresh
      that fails keeps the cards on screen
- [x] A new or hidden review re-ranks an open page without a reload
- [x] Component tests cover the cards; names with ñ show correctly
- [x] Nothing scrolls sideways at 320, 375, 425, 768, 1024 and 1440 px, and
      every button of ours is at least 44 px

**Progress (2026-12-01):** built; nothing committed.
- Changed: `FeaturedCards.tsx` shows the backend's list; `page.tsx`,
  `HomePage.tsx` and `api.ts` load and pass it. No place is picked by name.
- Checked: 10 new tests (cards and home page); all 528 website tests, lint,
  typecheck and the build pass. 36 local Playwright tests pass (home page
  flows on laptop and phone, accessibility on laptop).
- Measured in Chrome at 320, 375, 425, 768, 1024 and 1440 px: nothing wider
  than the screen, the badge on one line, every button 44 px, no console
  errors, all four cards fully faded in.
- At phone widths a name of more than two lines is cut with "…", as before.
- A skeleton is as tall as a card with a one-line name; a name on two lines
  makes its card 28 to 36 px taller than the skeleton, as before.
- **Not checked:** hiding or adding a real review on an open page (the team's
  data was left alone; re-ranking is tested with pretend answers), a real
  phone, Brave, and the live URL.
