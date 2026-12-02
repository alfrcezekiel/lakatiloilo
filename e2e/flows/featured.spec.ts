import { expect, test } from "../fixtures/test";

// Ticket 187: the home page's featured cards are the backend's list, in its
// order. Public reads only, on the local website and backend.
type Featured = { place_type: string; place_id: string; ranked: boolean };

test.describe("Featured by travelers", () => {
  test("the answer is at most two of each kind, and holds nothing about travelers", async ({ request }) => {
    const answer = await request.get("/api/v1/featured");
    expect(answer.status()).toBe(200);
    const featured: Featured[] = await answer.json();

    for (const type of ["destination", "accommodation"]) {
      expect(featured.filter((place) => place.place_type === type).length).toBeLessThanOrEqual(2);
    }
    for (const place of featured) {
      expect(Object.keys(place).sort()).toEqual(["place_id", "place_type", "ranked"]);
    }
  });

  test("the cards follow that order, and the first one opens its place", async ({ page, request }) => {
    const featured: Featured[] = await (await request.get("/api/v1/featured")).json();
    test.skip(featured.length === 0, "No places in the local database");
    await page.goto("/");

    const cards = page
      .getByRole("heading", { level: 2, name: "Featured places" })
      .locator("xpath=..")
      .getByRole("link");
    await expect(cards).toHaveCount(featured.length);
    for (const [i, place] of featured.entries()) {
      await expect(cards.nth(i)).toHaveAttribute("href", `/${place.place_type}s/${place.place_id}`);
      await expect(cards.nth(i)).toContainText(place.ranked ? "Traveler favorite" : "Featured");
    }

    const name = await cards.first().getByRole("heading").textContent();
    await cards.first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name!);
  });
});
