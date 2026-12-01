# Photo credits

Every place photo on Lakat Iloilo belongs to someone. We may only show it
when its owner's licence or permission allows it, and we credit the
photographer. Since the photo credits round (tickets 132–138, 2026-11-11)
the team records this on the dashboard.

## Crediting a place photo (the dashboard)

On **/admin/places**, open **Edit** on a place (or **Add a place**). Below the
photo is the **Photo credits and copyright** box:

| Field | Required | What to write |
|---|---|---|
| Photographer | yes | Their name or username |
| Publisher / website | no | Where the photo was published, e.g. Wikimedia Commons |
| Original photo URL | no | The photo's own page, starting with `https://` |
| Copyright licence | yes | CC BY 4.0, CC BY-SA 4.0, CC0 / Public domain, All rights reserved, Our team's own photo, or Other |
| Authorization status | yes | Allowed by its licence, Permission from the owner, Our team's own photo, or Not checked yet |
| Attribution / photo credits | yes | The line shown on the site; it fills itself in, and you can change it |

- **"All rights reserved" needs "Permission from the owner".** Ask the owner
  first; the dashboard and the database refuse it otherwise.
- **"Not checked yet" hides the photo from travelers.** Until the status is
  anything else, the home page cards, the featured cards and the place
  page show the Lakat Iloilo splash art instead, and no credit line. The
  photo stays uploaded, so choosing an allowed status shows it at once.
- A place with no credits, or "Not checked yet", shows **Credit missing** on
  /admin/places. Type "credit" in Find a place to list only those.
- Replacing a photo keeps its credits; the box then says **"Check these
  credits: the photo was changed."** until you save them again.

## Where travelers see credits

- Under the photo on the place's page: the credit line, linked to the
  original photo when there is a URL.
- On **/credits** (footer: "Photo credits"): under "Place photos", every
  allowed credit saved on the dashboard; under "From Wikimedia Commons", the
  older list kept in `src/lib/photo-credits.ts`.

Travelers never see the authorization status. Only admins and the backend
may read the credits table (supabase/sql/054 and 055).

## The splash art

`public/splash-desktop-1920x1080.webp` (1920 × 1080, the team's art; set in
`src/lib/splash.ts`). It fills the same frame as a photo would.

## Still to do

Most places have no credits saved yet, so they show the splash art until
the team credits them. Moving the 30 Wikimedia credits from
`src/lib/photo-credits.ts` into the dashboard is parked in `docs/LATER.md`.
Since 2026-11-30 the background of the home hero, the log-in pages
(/login, Forgot password, Set new password), the team sign-in
(/admin/login) and the admin dashboard is "Iloilo River, Taytay Forbes,
Bonifacio Drive SB, Iloilo Provincial Capitol drone (Iloilo City;
01-25-2026) (edited)" by **Patrickroque01**, **CC BY-SA 4.0**, from Wikimedia
Commons
(https://commons.wikimedia.org/wiki/File:Iloilo_River,_Taytay_Forbes,_Bonifacio_Drive_SB,_Iloilo_Provincial_Capitol_drone_(Iloilo_City;_01-25-2026)_(edited).jpg).
We cut its centre to 16:9 and resized it (`public/iloilo-river-aerial.jpg`
and its WebP copies, without the camera's Exif data); the Credits page
says so. It replaced the Unsplash mountain photo.

The photo the team first supplied, `public/lakatiloilo-background.jpeg`,
is **not cleared for use** and is no longer shown anywhere. The team found
it on the WONCA news page "Why You Should Join Us for WONCA APR 2026"
(https://www.globalfamilydoctor.com/News/WhyYouShouldJoinUsforWONCA-APR2026.aspx),
where it is stored as `Iloilo City_shutterstock_2305904237 (Large).jpg`: a
Shutterstock stock photo WONCA licensed for its own article. A stock
licence covers the buyer, not us. It was deleted from `public/` on
2026-11-30, before it was ever committed or pushed.
