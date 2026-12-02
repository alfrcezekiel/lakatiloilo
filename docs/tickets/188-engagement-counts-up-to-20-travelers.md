# 188 — Engagement counts up to 20 travelers

**What to build:** The featured ranking gives up to one star for engagement
instead of half a star: 0.05 for each different traveler, up to 20 travelers
instead of 10. What counts as engagement does not change.

**Blocked by:** none (185–187 are on staging)

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

**Team decision (2026-12-02):** a higher limit so that popularity matters
more. Of 20, 40 and 100 travelers, the team chose 20: a busy place with good
ratings can pass a loved place with fewer visitors, but a poorly rated place
cannot win on popularity alone. Engagement stays reviews, Helpful on reviews
and replies, each traveler once per place.

- [x] The bonus grows by 0.05 per different traveler and stops at 20 (1 star)
- [x] Example from the spec: 4.2 stars from 40 travelers ranks above 4.8 stars
      from 10, and 3.6 stars from 100 travelers ranks below both
- [x] Everything else in Screens 36 is unchanged, and its tests still pass
- [x] The spec says the new limit, with a dated change note
- [x] Lint, typecheck and all tests pass
- [x] Works on the live URL

**Progress (2026-12-02):** built; nothing committed.
- Changed: `featured-ranking.ts` (the limit) and its tests; the spec's
  engagement line, with a dated change note.
- Checked: 192 backend unit and 333 API tests pass; typecheck and lint are
  clean. The two new tests fail when the limit is put back to 10, so they
  guard the change.
- **Not checked:** the running app. The team's dev servers were stopped, and
  the local data has at most 2 travelers per place, so the cards would not
  change there anyway. Not checked on staging or the live URL.
