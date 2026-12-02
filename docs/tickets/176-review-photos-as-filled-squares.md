# 176 — Review photos as filled squares in one row

**What to build:** Under a review, its photos sit in one tidy row of
equal squares with rounded corners and a thin light border, like the
review form's photo row in the team's screenshot (2026-11-29). Each
photo fills its square, with the edges trimmed and the centre kept,
instead of the whole photo fitted inside with empty bands. Tapping a
photo still opens the whole, untrimmed photo in the viewer.

**Blocked by:** None

**Status:** confirmed by the team on the staging live URL (2026-12-02); waiting for the production release

- [x] Each square is about 112 px on a laptop; on a 375 px phone all four
      photos still fit in one row by shrinking
- [x] Portrait and landscape photos both fill their squares with no
      empty bands
- [x] Tapping or pressing Enter on a photo opens the whole photo in the
      viewer, with the arrows and "2 of 4" as before
- [x] The same row shows under reviews on place pages, on traveler
      profiles and on the admin Reports and Reviews screens
- [x] Nothing scrolls sideways at 320, 375, 768, 1024 and 1440 px
- [x] Works on the live URL: the team checks a review with four photos on
      a laptop and on a phone

**Progress (2026-11-29):** built and checked on localhost; the team
confirmed every box on localhost (2026-11-29). The live URL box waits
until it is merged and deployed.
- Changed: the review photo row is a grid of 4 equal columns, each at most
  112 px, so the photos share one row and shrink on a phone instead of
  wrapping. Each photo fills its square (trimmed, centre kept) instead of
  being fitted inside with empty bands. The viewer still opens the whole
  original. When Supabase image resizing is on (paid plan), the small copy
  is now cropped the same way ("cover" instead of "contain"), so it is not
  stretched. All four screens use the same component.
- Checked in the browser (localhost): a temporary local review with 4
  photo rows (written as the local seed admin, deleted afterwards; the 4
  previews pointed at real portrait and landscape photos in the browser,
  because the local files do not exist). The 4 squares sit on one line:
  112 px at 1440 and 768 px, 69 px at 375 px, 56 px at 320 px (each still
  over the 44 px tap minimum); every photo fills its square; nothing
  scrolls sideways. Clicking photo 2 opened the viewer at "2 of 4" with
  the original file, whole. Same row on the traveler profile and the
  admin Reviews screen (112 px squares, filled); Reports uses the same
  admin component.
- Tests: the review photo test now checks the grid, the filled squares,
  the "cover" copy and the original in the viewer (it checked the old
  "whole photo, never trimmed" rule before the team changed it). 270
  frontend tests, typecheck, lint and `npm run build` pass.
- Not checked: real uploaded photos (no local review has any), the
  Reports screen with a reported review, anything on the live URL.

