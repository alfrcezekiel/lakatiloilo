import { PLACE_PATH, placeName } from "../fixtures/places";
import { expect, test } from "../fixtures/test";

// A traveler finding a place, on a laptop and on a 375 px phone. Uses the
// team's running website and backend for public reads only.

test.describe("Browsing places", () => {
  test("the home page greets the traveler and lists places to visit", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle("Lakat Iloilo");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lakat na, Iloilo.");
    await expect(page.locator('a[href^="/destinations/"]').first()).toBeVisible();
  });

  test("searching by keyboard finds a place and Enter opens it", async ({ page }) => {
    const name = await placeName(page);
    await page.goto("/");
    const search = page.getByRole("combobox", { name: "Where to?" });

    await search.fill(name);

    const options = page.getByRole("option");
    await expect(options.first()).toBeVisible();
    await expect(options).toContainText([name]);

    await search.press("Enter");

    await expect(page).toHaveURL(new RegExp(`${PLACE_PATH}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  });

  test("a place page shows its name, About and Reviews, and leads back home", async ({ page }) => {
    const name = await placeName(page);
    await page.goto(PLACE_PATH);

    await expect(page).toHaveTitle(`${name} · Lakat Iloilo`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByRole("heading", { level: 2, name: "About" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Reviews" })).toBeVisible();

    await page.getByRole("link", { name: "Back to Home" }).click();

    await expect(page).toHaveURL(/\/$/);
  });

  test("opening a place from a home page card", async ({ page }) => {
    const name = await placeName(page);
    await page.goto("/");
    const card = page.locator(`a[href="${PLACE_PATH}"]`).first();
    await card.scrollIntoViewIfNeeded();

    await card.click();

    await expect(page).toHaveURL(new RegExp(`${PLACE_PATH}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  });

  test("an old or mistyped place link shows a friendly page, not an error", async ({ page }) => {
    await page.goto("/destinations/99999999-9999-4999-8999-999999999999");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Destination not found");
    await expect(page.getByText("This link may be old or mistyped.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to Home" })).toBeVisible();
  });

  test("no page scrolls sideways (nothing wider than the screen)", async ({ page }) => {
    for (const path of ["/", PLACE_PATH, "/login"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      const tooWide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(tooWide, `${path} is ${tooWide}px wider than the screen`).toBeLessThanOrEqual(0);
    }
  });
});
