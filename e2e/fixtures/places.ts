import { expect, type Page } from "@playwright/test";

// The places the local Playwright tests open: seed places (supabase/seed.sql)
// in this computer's own database, the same on every teammate's computer
// (code review 2026-11-30; before, they were places that exist only on the
// hosted database, so locally some tests checked a "not found" page without
// noticing). Staging and production are never used.
export const PLACE_ID = "10000000-0000-4000-8000-000000000007";
export const PLACE_PATH = `/destinations/${PLACE_ID}`;
export const STAY_PATH = "/accommodations/20000000-0000-4000-8000-000000000001";

// The place's name as it is now (a teammate may have changed it in /admin on
// their own database), and a clear message when it is not there.
export async function placeName(page: Page) {
  const answer = await page.request.get(`/api/v1${PLACE_PATH}`);
  expect(
    answer.ok(),
    `The seed place ${PLACE_ID} is not in your local database. Is the backend running, and the place not in the Trash? ` +
      "npm run db:reset brings the seed places back (it wipes the local database).",
  ).toBe(true);
  return ((await answer.json()) as { name: string }).name;
}
