import { test, expect } from "@playwright/test";
import { animeInfo } from "../data/source/anime.mjs";

const kang = () => animeInfo.characters.find(c => c.name === "강타");
const loaded = image => expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);

test("official portraits follow the season filter and remain selectable in character details", async ({ page }) => {
  await page.goto("/#anime-character");
  await page.locator("#animeSearchInput").fill("강타");
  await expect(page.locator("#animeCount")).toHaveText("1");
  const card = page.locator('[data-anime-character-card="강타"]');
  const image = card.locator(".anime-character-portrait");
  await expect(image).toHaveAttribute("src", new RegExp(kang().image?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") || "PORTRAIT_REQUIRED"));
  await loaded(image);
  await expect(image).toHaveCSS("object-fit", "cover");
  await expect(image).toHaveCSS("object-position", "50% 0%");
  await page.locator("[data-anime-character-season-filter] summary").click();
  await page.locator('[data-anime-character-season="metal-fight-2"]').click();
  await expect(image).toHaveAttribute("src", /kang-ta\/metal-fight-2\.png\?v=/);
  await loaded(image);
  await card.locator("h3 a").click();
  const modal = page.locator("#detailModal");
  await expect(modal).toBeVisible();
  await modal.locator(".modal-stage").evaluate(stage => Promise.all(stage.getAnimations().map(a => a.finished)));
  const geometry = await modal.evaluate(root => {
    const frame = root.querySelector(".modal-scroll-area").getBoundingClientRect();
    const image = root.querySelector("[data-character-portrait]").getBoundingClientRect();
    const panel = root.querySelector(".character-portrait-panel").getBoundingClientRect();
    return { top: image.top - frame.top, bottom: frame.bottom - image.bottom,
      centerOffset: Math.abs(image.left + image.width / 2 - panel.left - panel.width / 2) };
  });
  expect(geometry.top).toBeGreaterThanOrEqual(0);
  expect(geometry.bottom).toBeGreaterThanOrEqual(0);
  expect(geometry.centerOffset).toBeLessThan(15);
  const second = modal.locator('[data-character-portrait-season="metal-fight-2"]');
  await second.click();
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await expect(modal.locator("[data-character-portrait]")).toHaveAttribute("src", /kang-ta\/metal-fight-2\.png\?v=/);
  await loaded(modal.locator("[data-character-portrait]"));
  const first = modal.locator('[data-character-portrait-season="metal-fight"]');
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(modal.locator("[data-character-portrait]")).toHaveAttribute("src", /kang-ta\/metal-fight\.png\?v=/);
  await loaded(modal.locator("[data-character-portrait]"));
  await page.reload();
  await expect(modal.locator("[data-character-portrait]")).toBeVisible();
  await loaded(modal.locator("[data-character-portrait]"));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("portraits do not add seasonal appearances or images to other series", async ({ page }) => {
  await page.goto("/#anime-character");
  await page.locator("#animeSearchInput").fill("혜성");
  await expect(page.locator('[data-anime-character-card="혜성"]')).toHaveCount(1);
  await page.locator("[data-anime-character-season-filter] summary").click();
  await page.locator('[data-anime-character-season="metal-fight-4d"]').click();
  await expect(page.locator('[data-anime-character-card="혜성"]')).toHaveCount(0);
  await page.locator("[data-anime-character-season-filter] summary").click();
  await page.locator('[data-anime-character-season="all"]').click();
  await page.locator("#animeSearchInput").fill("구이수");
  const x = page.locator('[data-anime-character-card="구이수"]');
  await expect(x).toHaveCount(1);
  await expect(x.locator(".anime-character-portrait")).toHaveCount(0);
  await expect(x.getByRole("link", { name: "드랜소드", exact: true })).toHaveCount(0);
  await page.locator("#animeSearchInput").fill("");
  await expect(page.locator("#animeCount")).toHaveText(String(animeInfo.characters.length));
  await page.locator('.anime-page-step[data-anime-page="2"]').click();
  await expect(page.locator("[data-anime-character-card]")).toHaveCount(40);
  await expect(page.locator('[data-anime-character-card="강타"]')).toHaveCount(0);
  await page.locator('.anime-page-step[data-anime-page="1"]').click();
  await expect(page.locator('[data-anime-character-card="강타"] .anime-character-portrait')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("a failed portrait leaves the name and Bey links usable without a broken image", async ({ page }) => {
  await page.route("**/assets/images/metal-fight/characters/kang-ta/**", route => route.abort());
  await page.goto("/#anime-character");
  await page.locator("#animeSearchInput").fill("강타");
  await expect(page.locator("#animeCount")).toHaveText("1");
  const card = page.locator('[data-anime-character-card="강타"]');
  await expect(card.locator(".anime-character-portrait")).toHaveCount(0);
  await expect(card.locator("h3 a")).toHaveText("강타");
  await expect(card.locator(".anime-character-bey-chip").first()).toBeVisible();
  await expect(card).not.toHaveClass(/anime-character-card--illustrated/);
});
