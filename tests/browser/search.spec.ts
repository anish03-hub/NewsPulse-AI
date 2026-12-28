import { test, expect } from "@playwright/test";
import type { Article } from "../../src/types";

test("global headline and publisher search tolerates spacing and typography", async ({
  page,
  request,
}) => {
  const { articles } = (await (
    await request.get("/api/dashboard?mode=demo")
  ).json()) as { articles: Article[] };
  const rejected = articles.find((a) => a.headline.includes("Kangana"))!;
  expect(rejected.priority).toBe("Rejected");
  await page.goto("/");
  const search = page.getByRole("textbox", { name: "Search articles" });
  await expect(page.locator(".article-card").first()).toBeVisible();
  await search.fill("Kangana");
  await expect(page.locator(".article-card")).toHaveCount(1);
  await expect(page.locator(".article-card h3")).toHaveText(rejected.headline);
  await page
    .getByRole("button", { name: "High Priority", exact: true })
    .click();
  await search.fill("   bBc    BUSINESS   ");
  await expect(page.locator(".article-card")).toHaveCount(
    articles.filter((a) => a.publisher === "BBC Business").length,
  );
  await search.fill("india us trade");
  await expect(page.locator(".article-card").first()).toContainText(
    "India-US trade",
  );
  await search.fill("RBI   Economic   Times");
  const expected = articles.filter(
    (a) =>
      a.headline.toLowerCase().includes("rbi") &&
      a.publisher === "Economic Times",
  );
  await expect(page.locator(".article-card")).toHaveCount(expected.length);
  for (const card of await page.locator(".article-card").all())
    await expect(card).toContainText("Economic Times");
  await page.getByRole("button", { name: "Clear search", exact: true }).click();
  await expect(page.locator(".article-card")).toHaveCount(articles.length);
});

test("publisher, category, priority, dates and sort compose visibly", async ({
  page,
  request,
}) => {
  const { articles } = (await (
    await request.get("/api/dashboard?mode=demo")
  ).json()) as { articles: Article[] };
  await page.goto("/");
  await expect(page.locator(".article-card").first()).toBeVisible();
  await page.getByRole("button", { name: "Show filters" }).click();
  const publisher = page.getByRole("combobox", {
    name: "Publisher",
    exact: true,
  });
  await publisher.selectOption("Indian Express");
  await expect(page.locator(".article-card")).toHaveCount(
    articles.filter((a) => a.publisher === "Indian Express").length,
  );
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption("Banking & Policy");
  const matches = articles.filter(
    (a) =>
      a.publisher === "Indian Express" && a.category === "Banking & Policy",
  );
  await expect(page.locator(".article-card")).toHaveCount(matches.length);
  await page.getByRole("button", { name: "Show filters" }).click();
  await expect(
    page.getByRole("button", { name: "Remove Publisher filter" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Remove Category filter" }).click();
  await page.getByRole("button", { name: "Remove Publisher filter" }).click();
  await page.getByRole("button", { name: "Dashboard", exact: true }).click();
  await page.getByRole("button", { name: "Show filters" }).click();
  await page
    .getByRole("combobox", { name: "Priority", exact: true })
    .selectOption("Rejected");
  await expect(page.locator(".article-card")).toHaveCount(
    articles.filter((a) => a.priority === "Rejected").length,
  );
  await page
    .getByRole("button", { name: "Clear all filters", exact: true })
    .click();
  await page.getByLabel("From (IST)", { exact: true }).fill("2026-12-23");
  await page.getByLabel("To (IST)", { exact: true }).fill("2026-12-23");
  const dayStart = Date.parse("2026-12-23T00:00:00+05:30"),
    dayEnd = Date.parse("2026-12-24T00:00:00+05:30");
  await expect(page.locator(".article-card")).toHaveCount(
    articles.filter(
      (a) =>
        Date.parse(a.published_at) >= dayStart &&
        Date.parse(a.published_at) < dayEnd,
    ).length,
  );
  await page
    .getByRole("button", { name: "Clear all filters", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Sort articles" })
    .selectOption("newest");
  await expect(page.locator(".article-card h3").first()).toHaveText(
    [...articles].sort(
      (a, b) => Date.parse(b.published_at) - Date.parse(a.published_at),
    )[0].headline,
  );
  await page
    .getByRole("textbox", { name: "Search articles" })
    .fill("no-matching-story-xyz");
  await expect(
    page.getByRole("heading", { name: "No stories in this view" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear search and filters", exact: true })
    .click();
  await expect(page.locator(".article-card")).toHaveCount(articles.length);
});
