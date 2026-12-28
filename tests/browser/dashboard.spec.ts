import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("complete desktop research workflow", async ({ page, request }) => {
  await request.post("/api/demo/reset");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your news, distilled." }),
  ).toBeVisible();
  await expect(page.locator(".article-card").first()).toBeVisible({
    timeout: 60000,
  });
  await expect(page.locator(".article-card").last()).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "artifacts/dashboard-desktop.png" });
  await page.getByRole("button", { name: "View analysis" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByText("Relevance score", { exact: true }),
  ).toBeVisible();
  await page.locator('.breakdown summary').first().click();
  await expect(page.locator('.breakdown').first()).toHaveAttribute('open','');
  await expect(page.locator('.breakdown').first().locator('p')).toContainText('cosine');
  await page.screenshot({ path: "artifacts/story-analysis.png" });
  await page
    .getByRole("button", { name: "Save article", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("button", { name: "Saved", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: /Saved Articles/ }).click();
  await expect(page.locator(".article-card")).toHaveCount(1);
  await page.getByRole("button", { name: /All Articles/ }).click();
  await page.getByRole("textbox", { name: "Search articles" }).fill("BBC");
  await expect(page.locator(".article-card")).toHaveCount(2);
  await page.getByRole("textbox", { name: "Search articles" }).clear();
  await page.getByRole("button", { name: "Grid view" }).click();
  await expect(page.locator(".articles")).toHaveClass("articles grid");
  await page.getByRole("button", { name: "Show filters" }).click();
  await page
    .getByRole("combobox", { name: "Priority", exact: true })
    .selectOption("High");
  await expect(page.locator(".article-card").first()).toBeVisible();
  await page.getByRole("button", { name: "Analytics", exact: true }).click();
  await expect(page.locator(".chart-card")).toHaveCount(5);
  await page
    .locator(".chart-card")
    .first()
    .getByRole("button", { name: /Rejected \d/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Outside the brief." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.screenshot({ path: "artifacts/dashboard-dark.png" });
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await page.getByRole("button", { name: "Simulate incoming story" }).click();
  await expect
    .poll(async () => {
      const r = await request.get("/api/dashboard?mode=demo");
      return (await r.json()).stats.total;
    })
    .toBe(21);
  await page.getByRole("button", { name: /Notifications, \d+ unread/ }).click();
  await expect(page.locator(".notification-row").first()).toBeVisible();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.locator(".notification-row.unread")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("manual entry, JSON and CSV import, export and live refresh", async ({
  page,
  request,
}) => {
  await request.post("/api/demo/reset");
  const incoming = JSON.parse(readFileSync("data/demo-new-story.json", "utf8"));
  await page.goto("/");
  await expect(page.locator(".article-card").first()).toBeVisible();
  await page.getByRole("button", { name: "Add Article", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Headline", { exact: true }).fill(incoming.headline);
  await dialog
    .getByLabel("Publisher", { exact: true })
    .fill(incoming.publisher);
  await dialog
    .getByLabel("Publication time (your local time)", { exact: true })
    .fill("2026-12-23T10:18");
  await dialog
    .getByLabel("Original article URL", { exact: true })
    .fill(incoming.url);
  await dialog
    .getByLabel("Factual summary", { exact: true })
    .fill(incoming.summary);
  await dialog.getByRole("button", { name: "Add & analyze article" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect
    .poll(async () => {
      const r = await request.get("/api/dashboard?mode=demo");
      return (await r.json()).stats.total;
    })
    .toBe(21);
  await request.post("/api/demo/reset");
  await page
    .getByRole("button", { name: "Import Articles", exact: true })
    .click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose CSV or JSON file" }).click();
  await (
    await chooser
  ).setFiles({
    name: "incoming.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify([incoming])),
  });
  await expect
    .poll(async () => {
      const r = await request.get("/api/dashboard?mode=demo");
      return (await r.json()).stats.total;
    })
    .toBe(21);
  await request.post("/api/demo/reset");
  const fields = ["headline", "publisher", "url", "published_at", "summary"];
  const csv =
    fields.join(",") +
    "\n" +
    fields.map((k) => '"' + incoming[k].replaceAll('"', '""') + '"').join(",");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "incoming.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csv),
    });
  await expect
    .poll(async () => {
      const r = await request.get("/api/dashboard?mode=demo");
      return (await r.json()).stats.total;
    })
    .toBe(21);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("newspulse-shortlist.csv");
  await page.getByRole("button", { name: "Refresh News", exact: true }).click();
  await expect(
    page.locator(".mode-switch button").filter({ hasText: "Live" }),
  ).toHaveClass("chosen", { timeout: 30000 });
  await expect(page.locator(".article-card").first()).toBeVisible();
  await request.post("/api/demo/reset");
});
test("mobile layout, drawer and keyboard", async ({ page }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".article-card").first()).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await expect(page.locator(".article-card").last()).toHaveCSS("opacity", "1");
  await page.screenshot({ path: "artifacts/dashboard-mobile.png" });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Make it your own." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name: "Dashboard", exact: true }).click();
  await page.getByRole("button", { name: "View analysis" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCSS("width", "390px");
  await page.getByRole("button", { name: "Close dialog" }).click();
});
