import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pages = [
  { path: "/privacy", title: "Privacy Notice" },
  { path: "/accessibility", title: "Accessibility Statement" },
  { path: "/terms", title: "Terms of Use" },
];

for (const { path, title } of pages) {
  for (const theme of ["dark", "light"] as const) {
    test(`${title} renders accessibly in ${theme} mode`, async ({ page }) => {
      await page.addInitScript((value) => window.localStorage.setItem("daily-habit-theme", value), theme);
      await page.goto(path, { waitUntil: "domcontentloaded" });

      await expect(page).toHaveTitle(new RegExp(title));
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByRole("note")).toContainText("Draft for owner review");

      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test("landing footer opens the privacy notice and the legal page links back home", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.locator(".stitch-footer").getByRole("link", { name: "Privacy Notice" }).click();

  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Notice" })).toBeVisible();

  await page.getByRole("link", { name: /daily habit fitness gym home/i }).click();
  await expect(page).toHaveURL(/\/$/);
});
