import { expect, test } from "../fixtures/test";

// The FAQs on the home page and on /faqs (tickets 168–173), with the shown
// questions in the local database. Public reads only.

type Faq = { id: string; question: string; answer: string; topic: string };

test.describe("Frequently asked questions", () => {
  let faqs: Faq[];
  test.beforeEach(async ({ page }) => {
    const answer = await page.request.get("/api/v1/faqs");
    expect(answer.ok()).toBe(true);
    faqs = (await answer.json()) as Faq[];
    expect(faqs.length, "Your local database has no shown question: npm run db:reset brings the seed ones back.").toBeGreaterThan(0);
  });

  test("the public answer never holds hidden questions or who wrote them", async () => {
    for (const faq of faqs) expect(Object.keys(faq).sort()).toEqual(["answer", "id", "question", "topic"]);
  });

  test("/faqs shows every question, and opens one answer by keyboard", async ({ page }) => {
    await page.goto("/faqs");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Frequently asked questions");
    for (const { question } of faqs) await expect(page.getByRole("button", { name: question })).toBeVisible();

    const first = page.getByRole("button", { name: faqs[0].question });
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await first.focus();
    await page.keyboard.press("Enter");

    await expect(first).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText(faqs[0].answer.split(/\n\s*\n/)[0].trim().slice(0, 40)).first()).toBeVisible();
  });

  test("a topic link leads to its section", async ({ page }) => {
    await page.goto("/faqs");
    const links = page.getByRole("navigation", { name: "Topics" }).getByRole("link");
    expect(await links.count()).toBe(new Set(faqs.map(({ topic }) => topic)).size);

    const last = links.last();
    await last.click();

    const target = await last.getAttribute("href");
    await expect(page).toHaveURL(new RegExp(`${target}$`));
    await expect(page.locator(target!)).toBeInViewport();
  });

  test("the home page leads to /faqs and back, and nothing scrolls sideways", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: faqs[0].question })).toBeAttached();

    await page.locator('a[href="/faqs"]').first().click();
    await expect(page).toHaveURL(/\/faqs$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

    await page.getByRole("link", { name: "Back to Home" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
