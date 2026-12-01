import { expect, test } from "../fixtures/test";

// Cultural Sites & Museums on the home page (ticket 174), with the local
// database's own places. Public reads only.

type Place = { id: string; name: string; category: string };

test.describe("Cultural Sites & Museums", () => {
  let sites: Place[];
  test.beforeEach(async ({ page }) => {
    const answer = await page.request.get("/api/v1/destinations?category=cultural");
    expect(answer.ok()).toBe(true);
    sites = (await answer.json()) as Place[];
    expect(sites.length, "Your local database has no cultural site: npm run db:reset brings the seed ones back.").toBeGreaterThan(0);
  });

  test("the category is there once, under the id the website knows", async ({ page }) => {
    const categories = (await (await page.request.get("/api/v1/categories")).json()) as { id: string; name: string }[];

    expect(categories.filter(({ id }) => id === "cultural")).toHaveLength(1);
    expect(categories.filter(({ name }) => /^cultural sites/i.test(name))).toHaveLength(1);
    expect(sites.every(({ category }) => category === "cultural")).toBe(true);
  });

  test("the home page lists its places, and one opens", async ({ page }) => {
    await page.goto("/");
    // The skeleton is swapped for the list once the places arrive.
    const card = page.locator('#cultural-list a[href^="/destinations/"]').first();
    await expect(card).toBeAttached();
    const path = await card.getAttribute("href");
    expect(sites.map(({ id }) => `/destinations/${id}`)).toContain(path);

    await card.click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(sites.find(({ id }) => path!.endsWith(id))!.name);
  });

  test("the search finds one by its name", async ({ page }) => {
    await page.goto("/");
    const search = page.getByRole("combobox", { name: "Where to?" });

    await search.fill(sites[0].name);

    await expect(page.getByRole("option").filter({ hasText: sites[0].name }).first()).toBeVisible();
  });
});
