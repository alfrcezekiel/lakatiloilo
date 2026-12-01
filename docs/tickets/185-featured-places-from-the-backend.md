# 185 — Featured places from the backend

**What to build:** The backend works out which destinations and accommodations
travelers rate and engage with most, and answers GET /v1/featured.

**Blocked by:** none

**Status:** checked by the team on localhost (2026-12-01); the live URL is checked in ticket 187

- [x] GET /v1/featured answers up to 2 destinations and 2 accommodations, best
      first, using the ranking in Screens 36 of the spec
- [x] One 5-star review scores below ten reviews averaging 4.6
- [x] Each traveler counts once per place, and the bonus stops at 10 travelers
- [x] Ties follow the spec's order, and names with ñ sort correctly
- [x] Hidden, trashed and deleted content is left out, as the spec lists
- [x] A place averaging under 3 stars is never answered; empty spots are filled
      with places without reviews, those with an allowed photo first
- [x] The answer holds no traveler's id or name and no score
- [x] No migration, and no change to Row Level Security
- [x] Unit tests cover the ranking and its edge cases; API tests cover the
      answer and the refusal; lint, typecheck and all tests pass

**Notes:** the ranking is its own small file with unit tests, because the fake
database in the API tests is empty.

**Progress (2026-12-01):** built; nothing committed.
- Added: `backend/src/v1/featured/` (the ranking, the query, the endpoint),
  registered in `v1.module.ts`. No migration and no new grant.
- Checked: 16 unit tests and the API tests (4 kinds of address refusal, an
  empty list, the answer, 503) are new. All backend tests pass (191 unit, 333
  API); lint and typecheck are clean. curl on localhost, straight and through
  the website: 200 with 2 destinations and 2 accommodations; POST answers 404.
- What the query leaves out was run in the local database on made-up rows
  only, read only: hidden and trashed reviews with their likes and replies,
  and hidden, trashed and deleted replies, did not count; each traveler
  counted once. No saved data was read into it or changed.
- **Not checked:** staging, production and the live URL; hiding or trashing a
  real review on localhost (the team's data was left alone); the website
  build (no website file changed in this ticket).
