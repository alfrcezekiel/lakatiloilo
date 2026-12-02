# 177 — Photo picker keeps four in one row on phones

**What to build:** The review form's photo picker keeps its look from
the team's screenshot (squares, a Remove button under each, "4 of 4
photos. Remove one to add another.", then Add a video), and on a 375 px
phone its four photos and their Remove buttons stay in one row instead
of wrapping onto a second line.

**Blocked by:** None

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] On a laptop the picker looks as in the screenshot
- [x] On a 375 px phone four photos and their Remove buttons sit in one
      row of equal columns, and every Remove button is still easy to tap
- [x] Remove, Add more photos and the "4 of 4" line work as before, with
      the mouse and the keyboard
- [x] Nothing scrolls sideways at 320, 375, 768, 1024 and 1440 px
- [x] Works on the live URL: the team adds four photos to a review on a
      phone

**Progress (2026-11-29):** built and checked on localhost; the team
confirmed every box on localhost (2026-11-30). The live URL box waits
until it is merged and deployed.
- Changed: the picker's photos sit in a grid of 4 equal columns, each at
  most 112 px (the same row as under a posted review, ticket 176), so on a
  phone they shrink instead of wrapping. Below the sm width (640 px) a
  column is too narrow for the word, so Remove shows only its X and is
  44 px tall; from 640 px up it shows "X Remove" at 36 px, as in the
  screenshot. Every Remove keeps its name ("Remove photo 3") for screen
  readers. The "4 of 4 photos" line and Add more photos are unchanged.
- Checked in a real browser (Playwright, localhost, signed in as the
  local seed traveler; 4 test pictures, 2 wide and 2 tall, chosen in the
  form on Sining Molo Gallery, never posted): one row at every width, the
  4 photos and their Remove buttons each on one line, every picture
  filling its square, nothing scrolling sideways.
  320 px: 56 px squares, Remove 56 x 44 (X only);
  375 px: 69 px, 69 x 44; 425 px: 82 px, 82 x 44;
  768, 1024 and 1440 px: 112 px squares, "X Remove" 112 x 36.
  "4 of 4 photos. Remove one to add another." showed at every width.
- Tests: a new picker test (4 photos in one grid row of filled squares
  with the "4 of 4" line; Remove takes away the right photo and brings
  back Add more photos; the phone Remove is 44 px tall with its word from
  sm up). 278 frontend tests, typecheck and lint pass; the build passes
  (run in a separate copy, so the team's dev server was not touched).
- Not checked: keyboard use of Remove in the browser (the buttons are
  unchanged real buttons), anything on the live URL.
- **Decision (2026-11-29, team request):** from 640 px up Remove stays
  36 px tall, to match the team's screenshot (as before this ticket),
  although the frontend rule asks for 44 px. On phones it is 44 px.

