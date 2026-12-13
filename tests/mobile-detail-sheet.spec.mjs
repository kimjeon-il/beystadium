import { test, expect } from "@playwright/test";

const characterRoute = "/#CHARACTER-METAL-FIGHT-KANG-TA";
const modal = page => page.locator("#detailModal");
const settled = async page => {
  await expect(modal(page)).toBeVisible();
  await modal(page).evaluate(async el => {
    // Entry classes are scheduled on the next frame; include them before measuring.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    let animations = el.getAnimations({ subtree: true });
    while (animations.length) {
      await Promise.all(animations.map(animation => animation.finished.catch(() => {})));
      await new Promise(resolve => requestAnimationFrame(resolve));
      animations = el.getAnimations({ subtree: true }).filter(animation => animation.playState === "running");
    }
  });
};
const geometry = page => modal(page).locator(".modal-inner").evaluate(el => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, bottom: r.bottom };
});

test("mobile handle folds and reopens the sheet by tap and drag without changing the detail route", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto(characterRoute);
  await settled(page);
  const handle = modal(page).locator("[data-sheet-handle]");
  await expect(handle).toBeVisible();
  await expect(modal(page).locator("#modalClose")).toBeHidden();
  await handle.click();
  await expect(handle).toHaveAttribute("aria-expanded", "false");
  await expect(modal(page).locator("#modalContent")).toHaveAttribute("inert", "");
  await expect(page).toHaveURL(/#CHARACTER-METAL-FIGHT-KANG-TA$/);
  await handle.click();
  await expect(handle).toHaveAttribute("aria-expanded", "true");
  await settled(page);
  let r = await handle.boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width / 2, 820, { steps: 12 });
  await page.mouse.up();
  await expect(handle).toHaveAttribute("aria-expanded", "false");
  await settled(page);
  r = await handle.boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + 16);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width / 2, 350, { steps: 12 });
  await page.mouse.up();
  await expect(handle).toHaveAttribute("aria-expanded", "true");
  await expect(modal(page)).toBeVisible();
  expect(await modal(page).evaluate(el => el.matches(":modal"))).toBe(false);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(handle).toBeHidden();
  await expect(modal(page).locator("#modalClose")).toBeVisible();
});

test("mobile sheet permits background input and scroll, replaces details and preserves scroll on close", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/#anime-character");
  await page.locator('[data-anime-character-card="강타"] h3 a').click();
  await settled(page);
  expect(await modal(page).evaluate(el => el.matches(":modal"))).toBe(false);
  await expect(page.locator("body")).not.toHaveClass(/is-modal-open/);
  await expect(modal(page)).toHaveAttribute("aria-modal", "false");
  const r = await geometry(page);
  expect(r.left).toBeCloseTo(0);
  expect(r.width).toBe(393);
  expect(r.bottom).toBeCloseTo(852 - 68, 0);
  expect(r.top).toBeGreaterThan(200);
  await page.locator("#animeSearchInput").fill("태사자");
  await expect(page.locator("#animeCount")).toHaveText("2");
  const replacement = page.locator('[data-anime-character-card="태사자"] h3 a');
  await expect(replacement).toBeVisible();
  await replacement.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - 180));
  await replacement.click();
  await expect(modal(page).locator(".modal-name")).toHaveText("태사자");
  await page.locator("#animeSearchInput").fill("");
  await expect(page.locator("#animeCount")).toHaveText("80");
  await settled(page);
  await page.mouse.move(10, 160);
  await page.mouse.wheel(0, 450);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  const scrollY = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("Escape");
  await expect(modal(page)).toBeHidden();
  await expect.poll(() => page.evaluate(() => Math.abs(window.scrollY - scrollY))).toBeLessThan(3);
});

test("sheet layouts share bottom geometry and keep controls inside the sheet", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  for (const route of [characterRoute, "/#BEY-METAL-FIGHT-BB-70-GALAXY-PEGASIS-W105R2F", "/#MEDIA-BEY-VIRGO-ED145ES", "/#METAL-FIGHT-EPISODE-1"]) {
    await page.goto(route);
    await settled(page);
    const r = await geometry(page);
    expect(r.width).toBe(430);
    expect(r.height).toBeCloseTo(932 * .51, 0);
    expect(r.bottom).toBeCloseTo(932 - 68, 0);
    const close = await modal(page).locator("[data-sheet-handle]").boundingBox();
    expect(close.y).toBeGreaterThanOrEqual(r.top);
    expect(close.y + close.height).toBeLessThanOrEqual(r.bottom);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test("desktop dialog geometry and modality survive switching to a sheet and back", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(characterRoute);
  await settled(page);
  const before = await geometry(page);
  expect(before).toMatchObject({ left: 240, width: 960 });
  expect(before.height).toBeGreaterThan(260);
  expect(before.height).toBeLessThanOrEqual(680);
  expect(before.top + before.bottom).toBeCloseTo(900, 0);
  expect(await modal(page).evaluate(el => el.matches(":modal"))).toBe(true);
  await expect(page.locator("body")).toHaveClass(/is-modal-open/);
  await page.setViewportSize({ width: 393, height: 852 });
  await expect.poll(() => modal(page).evaluate(el => el.matches(":modal"))).toBe(false);
  await expect(page.locator("body")).not.toHaveClass(/is-modal-open/);
  await expect(modal(page).locator(".modal-name")).toHaveText("강타");
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => modal(page).evaluate(el => el.matches(":modal"))).toBe(true);
  await expect(page.locator("body")).toHaveClass(/is-modal-open/);
  expect(await geometry(page)).toEqual(before);
});

test("mobile sheet supports browser back, refresh and Escape", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/#anime-character");
  await page.locator('[data-anime-character-card="강타"] h3 a').click();
  await settled(page);
  await page.goBack();
  await expect(modal(page)).toBeHidden();
  await page.locator('[data-anime-character-card="강타"] h3 a').click();
  await settled(page);
  await page.reload();
  await settled(page);
  expect(await modal(page).evaluate(el => el.matches(":modal"))).toBe(false);
  await page.keyboard.press("Escape");
  await expect(modal(page)).toBeHidden();
  await expect(page).toHaveURL(/#anime-character/);
});

test("sheet preserves the changed background query and scroll through reload", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/#anime-character");
  await page.locator('[data-anime-character-card="강타"] h3 a').click();
  await settled(page);
  await page.locator("#animeSearchInput").fill("태사자");
  await expect(page.locator("#animeCount")).toHaveText("2");
  await page.evaluate(() => window.scrollTo(0, 150));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(150);
  await expect(page).toHaveURL(/#CHARACTER-METAL-FIGHT-KANG-TA$/);
  await page.reload();
  await settled(page);
  await expect(page.locator("#animeSearchInput")).toHaveValue("태사자");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(150);
  await page.keyboard.press("Escape");
  await expect(modal(page)).toBeHidden();
  await expect(page.locator("#animeSearchInput")).toHaveValue("태사자");
});

test("sheet retains nonzero background scroll through desktop locking and back", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/#anime-character");
  await page.locator('[data-anime-character-card="강타"] h3 a').click();
  await settled(page);
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(400);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => modal(page).evaluate(el => el.matches(":modal"))).toBe(true);
  await page.setViewportSize({ width: 393, height: 852 });
  await expect.poll(() => modal(page).evaluate(el => el.matches(":modal"))).toBe(false);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(400);
  await page.keyboard.press("Escape");
  await expect(modal(page)).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(400);
});
