import { test, expect } from "@playwright/test";
import { dismissDetail } from "./helpers/ui-assertions.mjs";

test("home browses domestic release months and opens domestic news with a return route", async ({ page }) => {
  await page.goto("/");
  const month = page.locator(".month-nav span");
  await expect(month).toHaveText(/^\d{4}년 \d+월$/);
  const current = await month.textContent();
  const older = page.getByRole("button", { name: "이전 발매월" });
  const newer = page.getByRole("button", { name: "다음 발매월" });
  await expect(newer).toBeDisabled();
  await older.click();
  await expect(newer).toBeEnabled();
  await expect(month).not.toHaveText(current);
  await newer.click();
  await expect(month).toHaveText(current);
  for (const [label, id] of [["최근 방영", /EPISODE-\d+$/], ["최근 출간", /^#BOOK-X-KR-\d+$/]]) {
    const link = page.locator(".home-news a").filter({ hasText: label });
    await expect(link).toHaveAttribute("href", id);
    const href = await link.getAttribute("href");
    await link.click();
    await expect(page.locator("#detailModal")).toBeVisible();
    expect(new URL(page.url()).hash).toBe(href);
    await dismissDetail(page);
    await expect(page).toHaveURL(/\/$/);
  }
});

test("manga selectors retain separate Korean and Japanese volumes across reload and detail", async ({ page }) => {
  await page.goto("/#manga-volume");
  const links = page.locator(".volume-list a");
  await expect(links.first()).toHaveAttribute("href", /^#BOOK-X-KR-/);
  const series = page.locator(".volume-controls .table-list-dropdown");
  await series.locator("summary").click();
  await series.locator('[data-volume-series="x"]').click();
  await expect(series.locator("summary")).toHaveText("베이블레이드 X");
  await page.locator(".volume-controls").getByRole("button", { name: "일본" }).click();
  await expect(links.first()).toHaveAttribute("href", /^#BOOK-X-JP-/);
  await page.reload();
  await expect(series.locator("summary")).toHaveText("베이블레이드 X");
  await expect(series.locator(".active")).toHaveAttribute("data-volume-series", "x");
  const items = await links.evaluateAll(rows => rows.map(row => [row.hash, row.querySelector("time").dateTime]));
  expect(items.length).toBeGreaterThanOrEqual(10);
  expect(items.every(([id, date], i) => id.startsWith("#BOOK-X-JP-") && (!i || items[i - 1][1] >= date))).toBe(true);
  await links.first().click();
  await dismissDetail(page);
  await expect(links.first()).toHaveAttribute("href", items[0][0]);
  await expect(series.locator("summary")).toHaveText("베이블레이드 X");
  await expect(series.locator(".active")).toHaveAttribute("data-volume-series", "x");
});

test("catalog keeps all columns accessible beside a nonmodal detail panel", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Wide catalog only");
  for (const width of [1200, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#toy-catalog?scope=bey&series=x&sort=no-asc");
    const grid = page.locator("#catalogGrid");
    const columns = () => grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    const cards = grid.locator(".catalog-card");
    await expect(cards.first()).toBeVisible();
    expect(await columns()).toBe(4);
    await cards.first().locator("button").click();
    const panel = page.locator('#detailModal[open][data-presentation="panel"]');
    await expect(panel).toBeVisible();
    expect(await columns()).toBe(3);
    const stage = await panel.locator(".modal-stage").boundingBox();
    const third = await cards.nth(2).boundingBox();
    expect(third.x + third.width).toBeLessThan(stage.x);
    expect(stage.x + stage.width).toBeLessThanOrEqual(width);
    await cards.nth(2).locator("button").click();
    await expect(panel).toHaveAttribute("data-detail-id", await cards.nth(2).getAttribute("data-id"));
    await page.reload();
    await expect(panel).toBeVisible();
    await dismissDetail(page);
    await expect(panel).toBeHidden();
    expect(await columns()).toBe(4);
  }
});

test("device accent adapts to both schemes without recoloring emphasis badges", { tag: "@visual" }, async ({ page }) => {
  await page.goto("/#search?q=BX-01&scope=all");
  const badge = page.locator(".search-result-kind").first();
  await expect(badge).toBeVisible();
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    const colors = await badge.evaluate((element, dark) => {
      const root = document.documentElement;
      const sample = color => {
        const swatch = document.createElement("span");
        swatch.style.color = color;
        element.append(swatch);
        const result = getComputedStyle(swatch).color;
        swatch.remove();
        return result;
      };
      const native = sample("AccentColor");
      const exposed = root.hasAttribute("data-device-accent");
      const background = () => getComputedStyle(element).backgroundColor;
      const initial = background();
      const accent = () => sample("var(--ui-accent)");
      const current = accent();
      root.removeAttribute("data-device-accent");
      const fallback = accent();
      root.setAttribute("data-device-accent", "");
      root.style.setProperty("--device-accent", dark ? "oklch(.2 .08 145)" : "oklch(.9 .08 145)");
      const custom = accent();
      const emphasis = background();
      root.style.removeProperty("--device-accent");
      root.toggleAttribute("data-device-accent", exposed);
      return { native, exposed, initial, current, fallback, custom, emphasis };
    }, scheme === "dark");
    expect(colors.fallback).toBe(scheme === "light" ? "rgb(7, 77, 221)" : "rgb(90, 168, 255)");
    if (colors.native === "rgb(0, 117, 255)") expect(colors.exposed).toBe(false);
    if (!colors.exposed) expect(colors.current).toBe(colors.fallback);
    expect(colors.emphasis).toBe(colors.initial);
    expect(colors.custom).toBe(scheme === "light" ? "oklch(0.48 0.08 145)" : "oklch(0.78 0.08 145)");
  }
});

test("series and search fields align across collection views", { tag: "@visual" }, async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile";
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [route, panel] of [["toy-release", "release"], ["anime-episode", "anime-episodes"], ["anime-character", "anime"]]) {
    await page.goto("/#" + route);
    const toolbar = page.locator(`[data-app-panel="${panel}"].active :is(.table-list-controls,.anime-toolbar)`);
    await expect(toolbar.locator(".search-box")).toBeVisible();
    await expect(toolbar.locator(".catalog-dropdown summary")).toBeVisible();
    const [search, series] = await toolbar.evaluate(el =>
      [".search-box", ".catalog-dropdown summary"].map(selector =>
        el.querySelector(selector).getBoundingClientRect().toJSON()
      )
    );
    expect(search.height).toBeCloseTo(40, 1);
    expect(series.height).toBeCloseTo(40, 1);
    expect(Math.abs(series.y - search.y - (mobile ? 48 : 0))).toBeLessThanOrEqual(1);
    if (mobile) expect(Math.abs(search.x + search.width - series.x - series.width)).toBeLessThanOrEqual(1);
  }
});

test("search focus recolors the original rule without a second line", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [route, id] of [["", "overview"], ["toy-catalog", "catalog"], ["toy-release", "release"],
    ["anime-character", "anime"], ["anime-episode", "animeEpisode"], ["search?q=x", "searchResults"]]) {
    await page.goto("/#" + route);
    const input = page.locator("#" + id + "SearchInput");
    await expect(input).toBeVisible();
    await input.blur();
    const bar = input.locator("..");
    const measure = () => bar.evaluate(node => {
      const style = getComputedStyle(node);
      return [node.getBoundingClientRect().bottom, style.borderBottomWidth, style.borderBottomColor];
    });
    const [bottom, width, color] = await measure();
    await input.focus();
    await expect(bar).not.toHaveCSS("border-bottom-color", color);
    await expect(bar).toHaveCSS("box-shadow", "none");
    expect((await measure()).slice(0, 2)).toEqual([bottom, width]);
  }
});

test("included products keep the arrow centered in the text row", async ({ page }) => {
  await page.goto("/#BEY-METAL-FIGHT-BB-28-STORM-PEGASIS-105RF");
  const links = page.locator(".bey-products .bey-product-link");
  await expect(links.first()).toBeVisible();
  const rows = await links.evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(node);
    const text = range.getBoundingClientRect();
    return {
      position: getComputedStyle(node, "::after").position,
      alignment: getComputedStyle(node).alignItems,
      offset: Math.abs(text.top + text.height / 2 - box.top - box.height / 2)
    };
  }));
  expect(rows.length).toBeGreaterThan(1);
  for (const row of rows) {
    expect(row.position).toBe("static");
    expect(row.alignment).toBe("center");
    expect(row.offset).toBeLessThanOrEqual(1);
  }
});

test("region switches share an inset selection in both list views", { tag: "@visual" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [route, selector] of [["toy-release", ".release-panel"], ["manga-volume", ".volume-controls"]]) {
    await page.goto("/#" + route);
    const tabs = page.locator(selector + " .release-region-tabs");
    for (const region of ["한국", "일본"]) {
      const selected = tabs.getByRole("button", { name: region });
      if (region === "일본") await selected.click();
      await expect(selected).toHaveAttribute("aria-pressed", "true");
      const bounds = await selected.evaluate(button => {
        const rect = button.getBoundingClientRect();
        const group = button.parentElement.getBoundingClientRect();
        return [group.height, rect.height, rect.top - group.top, group.bottom - rect.bottom,
          Math.min(rect.left - group.left, group.right - rect.right)].map(Math.round);
      });
      expect(bounds).toEqual([36, 28, 4, 4, 4]);
      await expect(tabs).toHaveCSS("border-radius", "4px");
      await expect(selected).toHaveCSS("border-radius", "4px");
    }
  }
});

test("dropdowns distinguish pointer and keyboard focus and stay on screen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [route, selector] of [
    ["", "#overviewSearchScope"],
    ["toy-catalog", "#catalogSearchScope"],
    ["toy-catalog", ".catalog-sort-dropdown"],
    ["toy-release", ".release-panel .table-list-dropdown"],
    ["anime-character", ".anime-panel .table-list-dropdown"],
    ["anime-episode", ".anime-episodes-panel .table-list-dropdown"],
    ["manga-volume", ".volume-controls .table-list-dropdown"]
  ]) {
    await page.goto("/#" + route);
    const dropdown = page.locator(selector);
    const trigger = dropdown.locator("summary");
    const menu = dropdown.locator(".catalog-dropdown-menu");
    await trigger.click();
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveCSS("box-shadow", "none");
    await expect(trigger).toHaveCSS("outline-style", "none");
    await expect(menu.locator(".active")).toHaveCount(1);
    expect(await menu.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= document.documentElement.clientWidth + 1;
    })).toBe(true);
    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("button").first()).toBeFocused();
    await page.keyboard.press("End");
    await expect(menu.getByRole("button").last()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS("outline-style", "solid");
  }
});
