# 187 — Featured by travelers: final check

**What to build:** The whole round checked, first on localhost, then live.

**Blocked by:** 185, 186

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] Lint, typecheck, all tests and the build pass
- [x] The local Playwright home page flows and accessibility checks pass
- [x] The spec, README and USER-TEST.md do not describe the old cards
- [x] The team checks the cards on localhost
- [x] Works on the live URL: every line of the spec's checklist for this round
      is confirmed by the team

**Notes:** tests run on localhost only. The team's local data is not changed
or reset.

**Progress (2026-12-01):** nothing committed.
- The team confirmed tickets 185 and 186 on localhost and their boxes are
  ticked.
- Passing: 528 website, 191 backend unit and 333 API tests; typecheck; the
  build; lint with 0 errors (one old warning, in `public/signed-in.js`).
- Playwright on localhost, laptop and phone: 128 passed, 8 skipped
  (laptop-only or phone-only), 0 failed, with the new `featured` flow.
- Docs: PHOTO-CREDITS, USER-TEST (a dated note; the old test result stays)
  and TESTING updated. The spec's older lines keep their wording, with the
  dated note pointing to Screens 36.
- **Open:** the README picture and its description still show Featured and
  Trending. A new picture needs real places, and localhost has test entries.
- **Not checked:** Lighthouse, ZAP and k6 for this round, a real phone,
  Brave, and the live URL.

**Change (2026-12-02, team request): the README picture.** The README shows
`docs/images/home-page-featured.webp`, with the new featured cards; the old
`home-page.webp` is removed. It is a screenshot from localhost (it shows the
test place "fdfdsfdsfsfsfdsf" and the development "N" badge), kept for now.
The team replaces it with a screenshot of the production site once this round
is deployed there.
