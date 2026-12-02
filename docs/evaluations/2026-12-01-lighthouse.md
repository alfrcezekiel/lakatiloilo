# Page speed, accessibility and quality, localhost only — 2026-12-01

**Tools:** Lighthouse 13.6.0 (`npm run perf:lighthouse`) and axe-core through
Playwright · **Target:** a production build on `localhost:3100`, local
database · **Ran:** 1 December, about 12:05, alone, on mains power (CPU score
2,896 to 3,200), three phone runs and two laptop runs · **Pass marks:**
unchanged (`budgets.mjs`). The place page is the seed's Mount Talabukon.

## Verdict

**Accessibility and SEO are 100 everywhere. Four marks fail:** place page LCP
and Performance on a phone, home TBT on a phone, and Best Practices of home on
a laptop.

| Page | Perf. | A11y | Best pr. | SEO | LCP (≤ 2.5 s) | CLS (≤ 0.1) | TBT (≤ 200 ms) |
|---|---|---|---|---|---|---|---|
| **Phone** home | 91, 95, 95 ✓ | 100 | 100 | 100 | 1.06 to 1.10 s ✓ | 0 ✓ | **392, 266, 259 ms ✗** |
| Phone place | **83, 82, 84 ✗** | 100 | 100 | 100 | **4.36 to 4.37 s ✗** | 0 ✓ | 152, 189, 143 ms ✓ |
| Phone log in | 100 ✓ | 100 | 100 | 100 | 0.91 s ✓ | 0.03 ✓ | 36 to 41 ms ✓ |
| **Laptop** home | 100 ✓ | 100 | **77 ✗** | 100 | 0.29 s ✓ | 0 ✓ | 0 to 1 ms ✓ |
| Laptop place | 98 ✓ | 100 | 100 | 100 | 1.09 s ✓ | 0 ✓ | 0 ms ✓ |
| Laptop log in | 100 ✓ | 100 | 100 | 100 | 0.25 s ✓ | 0.01 ✓ | 0 ms ✓ |

Security in every run: CSP enforced with nonces, no CSP violation, no request
to the backend's address. Accessibility and SEO come from runs 1 and 2; all
marks are in `performance/lighthouse/reports/2026-12-01/` (git-ignored).

**axe (WCAG 2.2 AA):** 10 of 10 checks pass: home, a place, an accommodation,
FAQs, credits, place not found, log in, forgot password, and the reviews
controls in two states. axe finds about a third of problems; a keyboard and
screen-reader pass is still by hand.

## The failures

1. **Place page on a phone: LCP 4.37 s, Performance 82 to 84.** The same as
   2026-11-27 (4.54 s) and accepted then. The simulated slow 4G shares the
   connection; the picture really appeared after 0.15 to 0.18 s here.
   New since then: `signed-in.js` (2 KB) is render-blocking too, with the two
   stylesheets; Lighthouse estimates about 300 ms for the three together.
2. **Home on a phone: TBT 259 to 392 ms.** On 2026-11-27 it was 159 ms, and on
   2026-11-22 the team accepted an average of 193 ms. **It got worse.** The
   biggest share is React's own file (830 to 1,050 ms of work, longest tasks
   105 to 198 ms), then the page itself (about 550 to 600 ms). Which change
   caused it is **not** established; the FAQs, Cultural Sites and navbar
   rounds came in between.
3. **Home on a laptop: Best Practices 77.** Wikimedia sets two cookies on its
   photos (`thumb.wikimedia.org`). Theirs, not ours (known since 2026-11-18).

## Runs that do not count

1 December 9:24 on battery (Lighthouse warned: CPU score 1,539), and the
11:42 runs that overlapped with another session. The 30 November runs agree
with the table, except place TBT over the limit once (203 ms) with the
laptop's memory almost full.
