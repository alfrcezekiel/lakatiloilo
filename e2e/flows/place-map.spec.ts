import { STAY_PATH } from "../fixtures/places";
import { expect, test } from "../fixtures/test";

// The 3D map on the place pages (tickets 178–184) when Mapbox can't be
// reached: the safety net stops every request that leaves this computer, so
// no map is ever billed. What the map does once it runs is tested with a
// pretend Mapbox in src/components/PlaceMapBehaviour.test.tsx.

type Place = { id: string; category: string; summit_elevation_m: number | null };

test.describe("A place's map, with Mapbox out of reach", () => {
  const openMap = async (page: import("@playwright/test").Page, path: string) => {
    await page.goto(path);
    await page.locator("#location").scrollIntoViewIfNeeded();
    await expect(page.getByText("Loading the map…")).toBeVisible();
  };
  const destinations = async (page: import("@playwright/test").Page) =>
    (await (await page.request.get("/api/v1/destinations")).json()) as Place[];

  test("says it is loading, then shows the address and Get directions instead", async ({ page }) => {
    await openMap(page, STAY_PATH);

    // 20 seconds without a map (START_LIMIT_MS).
    const directions = page.locator("#location").getByRole("link", { name: /Get directions/ });
    await expect(directions).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Loading the map…")).toHaveCount(0);
    expect(decodeURIComponent((await directions.getAttribute("href")) ?? "")).toMatch(/1[01]\.\d+,12[123]\.\d+/);
    await expect(page.getByRole("heading", { level: 2, name: /Reviews/ })).toBeVisible();
  });

  test("enlarges and closes with Escape, and the page scrolls again", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "local-phone", "Enlarge is for phones and tablets.");
    await openMap(page, STAY_PATH);

    await page.getByRole("button", { name: "Enlarge map" }).last().click();
    const dialog = page.getByRole("dialog", { name: /full screen/ });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Make the map smaller" })).toBeFocused();

    await page.keyboard.press("Escape");

    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Enlarge map" }).last()).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).not.toBe("hidden");
  });

  test("a mountain shows its own summit elevation, and only a mountain does", async ({ page }) => {
    const places = await destinations(page);
    for (const place of places) expect(place).toHaveProperty("summit_elevation_m");
    const summit = /^Summit [\d,]+ m above sea level$/;

    const mountain = places.find((p) => p.category === "mountain" && p.summit_elevation_m);
    if (mountain) {
      await openMap(page, `/destinations/${mountain.id}`);
      const line = page.getByText(summit).filter({ visible: true });
      await expect(line).toHaveText(`Summit ${mountain.summit_elevation_m!.toLocaleString("en-US")} m above sea level`);
    }
    const others = [places.find((p) => p.category === "nature"), places.find((p) => p.category === "mountain" && !p.summit_elevation_m)];
    for (const path of [...others.filter((p) => p !== undefined).map((p) => `/destinations/${p.id}`), STAY_PATH]) {
      await openMap(page, path);
      await expect(page.getByText(summit)).toHaveCount(0);
    }
  });

  test("its buttons are at least 44 px and nothing scrolls sideways, at every width", async ({ page, isMobile }) => {
    test.skip(isMobile, "All widths are checked on the laptop project.");
    const mountain = (await destinations(page)).find((p) => p.category === "mountain");
    expect(mountain).toBeDefined();

    for (const width of [320, 375, 425, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 820 });
      await openMap(page, `/destinations/${mountain!.id}`);

      const problems = await page.evaluate(() => {
        const small = [...document.querySelectorAll("#location button, #location a")]
          .filter((e) => !e.className.includes("mapboxgl") && e.getClientRects().length > 0)
          .filter((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height) < 43.9)
          .map((e) => e.getAttribute("aria-label") ?? e.textContent);
        const sideways = document.documentElement.scrollWidth - window.innerWidth;
        return sideways > 0 ? [...small, `${sideways} px too wide`] : small;
      });
      expect(problems, `at ${width} px`).toEqual([]);
    }
  });
});
