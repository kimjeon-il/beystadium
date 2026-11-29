import { expect, test } from "@playwright/test";
import { waitForAnimations } from "./helpers/ui-assertions.mjs";

test("Sport-Tech follows OS theme changes without moving catalog layout", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/#toy-catalog?scope=bey&series=x");
  await expect(page.locator("#catalogGrid .catalog-card").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await waitForAnimations(page.locator(".catalog-panel.active"), { subtree: false });

  const readState = () => page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    bounds: document.querySelector(".catalog-control-bar").getBoundingClientRect().toJSON()
  }));
  const lightState = await readState();
  await expect(page.locator("html")).not.toHaveAttribute("data-sport-theme");
  await expect(page.locator(".sport-theme-switch, [data-preview-mode]")).toHaveCount(0);

  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(async () => (await readState()).background).not.toBe(lightState.background);
  await waitForAnimations(page.locator("body"), { subtree: false });
  const darkState = await readState();
  for (const key of ["x", "y", "width", "height"]) {
    expect(Math.abs(darkState.bounds[key] - lightState.bounds[key])).toBeLessThan(1);
  }
  await expect(page).toHaveURL(/\/#toy-catalog/);

  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(async () => (await readState()).background).toBe(lightState.background);
});

test("Preview theme buttons are absent on every main route", async ({ page }) => {
  for (const hash of ["", "#toy-catalog?scope=bey&series=x", "#toy-release", "#anime-character", "#anime-episode", "#manga-character", "#manga-serial", "#search?q=BX-01&scope=bey"]) {
    await page.goto(`/${hash}`);
    await expect(page.locator(".app-panel.active")).toBeVisible();
    await expect(page.locator(".sport-theme-switch, [data-preview-mode]")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-sport-theme");
  }
});

const paletteContrast = page => page.evaluate(() => {
  const probe = document.createElement("span");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  document.body.append(probe);
  const color = token => {
    probe.style.color = `var(--ui-${token})`;
    return getComputedStyle(probe).color;
  };
  const luminance = token => {
    context.fillStyle = color(token);
    context.fillRect(0, 0, 1, 1);
    const channels = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
      .map(channel => channel / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const contrast = (ink, surface) => {
    const a = luminance(ink);
    const b = luminance(surface);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };
  const surfaces = ["bg", "surface", "surface-raised", "section-bg", "control", "control-hover", "selected-bg"];
  const result = {
    accent: color("accent"),
    text: Math.min(...["text", "muted", "accent", "error"]
      .flatMap(ink => surfaces.map(surface => contrast(ink, surface)))),
    focus: Math.min(...surfaces.map(surface => contrast("focus-color", surface))),
    meter: contrast("accent", "stat-track"),
    native: getComputedStyle(document.documentElement).accentColor
  };
  probe.remove();
  return result;
});

test("system accent hues retain text, focus and meter contrast in both themes", async ({ page }) => {
  await page.goto("/");
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    const accents = new Set();
    for (const seed of ["#ffffff", "#000000", "#fadb14", "#b23891", "#138467"]) {
      await page.locator("html").evaluate((root, value) => root.style.setProperty("--ui-accent-source", value), seed);
      const palette = await paletteContrast(page);
      accents.add(palette.accent);
      expect(palette.text).toBeGreaterThanOrEqual(4.5);
      expect(palette.focus).toBeGreaterThanOrEqual(3);
      expect(palette.meter).toBeGreaterThanOrEqual(3);
      expect(palette.native).toBe("auto");
    }
    expect(accents.size).toBeGreaterThanOrEqual(4);
  }
});

test("unsupported system accent uses the site colors and forced colors keeps selection and focus", async ({ page }) => {
  await page.route("**/styles/sport-tech-preview.css?*", async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      "@supports (color: oklch(from AccentColor 0.42 min(c, 0.14) h))",
      "@supports (color: unsupported-system-accent)"
    );
    await route.fulfill({ response, body });
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/#toy-catalog?scope=bey&series=x");
  expect((await paletteContrast(page)).accent).toBe("rgb(23, 92, 211)");
  await page.emulateMedia({ colorScheme: "dark" });
  expect((await paletteContrast(page)).accent).toBe("rgb(90, 168, 255)");

  await page.emulateMedia({ forcedColors: "active" });
  const tabs = page.getByRole("navigation", { name: "완구 메뉴" });
  await expect(tabs.getByRole("link", { name: "도감" })).toHaveCSS("outline-width", "1px");
  const release = tabs.getByRole("link", { name: "발매목록" });
  await release.focus();
  await expect(release).toHaveCSS("outline-width", "2px");
  await expect(release).toHaveCSS("outline-style", "solid");
});
