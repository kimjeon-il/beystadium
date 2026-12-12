import { dismissDetail } from "./helpers/ui-assertions.mjs";
import { expect, test } from "@playwright/test";

test("primary categories open their defaults and stay selected across their subpages", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile";
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: mobile ? "모바일 주 메뉴" : "주 메뉴", exact: true });
  await expect(nav.getByRole("button")).toHaveText(mobile
    ? ["홈", "완구", "검색", "애니메이션", "만화"]
    : ["홈", "완구", "애니메이션", "만화"]);
  for (const [name, address, selected, alternate, alternateAddress] of [
    ["완구", /#toy-catalog/, "도감", "발매목록", /#toy-release$/],
    ["애니메이션", /#anime-episode$/, "방영목록", "등장인물", /#anime-character$/],
    ["만화", /#manga-volume$/, "단행본 목록", "등장인물", /#manga-character$/]
  ]) {
    const destination = nav.getByRole("button", { name, exact: true });
    const tabs = page.getByRole("navigation", { name: `${name} 메뉴`, exact: true });
    await destination.click();
    await expect(page).toHaveURL(address);
    await expect(tabs.getByRole("link", { name: selected })).toHaveAttribute("aria-current", "page");
    await tabs.getByRole("link", { name: alternate }).click();
    await expect(page).toHaveURL(alternateAddress);
    await expect(tabs.getByRole("link", { name: alternate })).toHaveAttribute("aria-current", "page");
    await expect(destination).toHaveAttribute("aria-current", "page");
    if (name === "완구") await expect(page.locator(mobile ? "#mobileTopbarTitle" : "#releaseTitle")).toHaveText("완구 발매목록");
  }
  await page.reload();
  await expect(page.getByRole("navigation", { name: "만화 메뉴" }).getByRole("link", { name: "등장인물" }))
    .toHaveAttribute("aria-current", "page");
  await expect(page.getByText("준비 중입니다.", { exact: true }).filter({ visible: true })).toBeVisible();
  await nav.getByRole("button", { name: "홈", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("unified-search shortcuts retain the query and synchronize the existing scope control", async ({ page }) => {
  await page.goto("/#search?q=BX-01&scope=product");
  await expect(page.locator("#searchResultsSearchInput")).toHaveValue("BX-01");
  await expect(page.locator('.search-category-button[data-search-results-scope-tab="product"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator('.search-category-button[data-search-results-scope-tab="bey"]').click();
  await expect(page).toHaveURL(/#search\?q=BX-01&scope=bey/);
  await expect(page.locator("#searchResultsSearchScope")).toHaveAttribute("data-scope", "bey");
  await expect(page.locator('.search-category-button[data-search-results-scope-tab="bey"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('.search-category-button[aria-pressed="true"]')).toHaveCount(1);
  await page.reload();
  await expect(page.locator("#searchResultsSearchInput")).toHaveValue("BX-01");
  await expect(page.locator('.search-category-button[data-search-results-scope-tab="bey"]')).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("mobile navigation centers search and returns to a filtered catalog URL", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "mobile bottom navigation");
  await page.goto("/#toy-catalog?scope=bey&series=x&sort=no-desc&page=1&q=%EB%93%9C%EB%9E%9C");
  await expect(page.locator("#catalogSearchInput")).toHaveValue("드랜");
  const buttons = page.locator(".mobile-bottom-nav > button");
  await expect(buttons).toHaveCount(5);
  await expect(buttons.nth(0)).toHaveAttribute("data-sidebar-home", "");
  await expect(buttons.nth(1)).toHaveAttribute("data-category-catalog-open", "");
  await expect(buttons.nth(2)).toHaveAttribute("data-mobile-search-open", "");
  await expect(buttons.nth(3)).toHaveAttribute("data-category-anime-episodes-open", "");
  await expect(buttons.nth(4)).toHaveAttribute("data-category-manga-volumes-open", "");
  await buttons.nth(2).click();
  await expect(page).toHaveURL(/#search/);
  await expect(page.locator("#searchResultsSearchInput")).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/#toy-catalog\?scope=bey&series=x/);
  await expect(page.locator("#catalogSearchInput")).toHaveValue("드랜");
  await expect(page.locator("#catalogSearchScope")).toHaveAttribute("data-scope", "bey");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("closing a detail returns to its existing catalog route and filter state", async ({ page }) => {
  await page.goto("/#toy-catalog?scope=bey&series=x&sort=no-desc&page=1&q=%EB%93%9C%EB%9E%9C");
  const action = page.locator("#catalogGrid .catalog-card-action").first();
  await expect(action).toBeVisible();
  await action.click();
  await expect(page.locator("#detailModal")).toBeVisible();
  await dismissDetail(page);
  await expect(page.locator("#detailModal")).toBeHidden();
  await expect(page).toHaveURL(/#toy-catalog\?scope=bey&series=x/);
  await expect(page.locator("#catalogSearchInput")).toHaveValue("드랜");
  await expect(page.locator("#catalogSeriesFilter")).toHaveAttribute("data-scope", "x");
});
