import { expect, test } from "@playwright/test";

test("P1 home exposes only search and can be reached from the shared menu", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile";
  const nav = page.locator(mobile ? ".mobile-bottom-nav" : ".topbar-primary-nav");
  const home = nav.locator("[data-sidebar-home]");
  await page.goto("/");
  await expect(home).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".overview-home > *")).toHaveCount(1);
  await expect(page.locator(".overview-hero, .overview-quick-links, .overview-series, .brand-mark")).toHaveCount(0);

  const homeSearch = page.getByRole("search", { name: "통합검색" }).getByLabel("검색어", { exact: true });
  await homeSearch.click();
  await homeSearch.fill("BX-53");
  await expect(page.getByRole("listbox", { name: "검색결과 미리보기" })).toBeVisible();
  await homeSearch.press("Enter");
  await expect(page.locator("#searchResultsSearchInput")).toHaveValue("BX-53");
  await expect(page.locator("#globalGrid .search-result-item").first()).toBeVisible();
  await home.click();
  await expect(homeSearch).toBeVisible();

  await nav.locator("[data-category-catalog-open]").click();
  await expect(page.locator("#catalogGrid .catalog-card").first()).toBeVisible();
  await home.click();
  await expect(home).toHaveAttribute("aria-current", "page");
  await expect(homeSearch).toBeVisible();

  await page.goto("/#toy-release?region=kr&series=topblade&q=");
  await expect(page.locator(".release-product-row")).toHaveCount(68);
  await expect(page.locator(".release-product-row").first()).toHaveAttribute("data-release-region", "kr");
});

test("P1 tablet filter hides incompatible lines and applies removable filters", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Test the tablet toolbar with a resized viewport.");
  await page.setViewportSize({ width: 768, height: 850 });
  await page.goto("/#toy-catalog?scope=bey&series=x");
  await page.locator("#mobileCatalogFilterOpen").click();
  const sheet = page.getByRole("dialog", { name: "완구 도감 필터" });
  await expect(sheet.getByRole("button", { name: "4D", exact: true })).toBeHidden();
  await expect(sheet.getByRole("button", { name: "베이직라인", exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: "공격형", exact: true }).click();
  await sheet.getByRole("button", { name: "필터 적용" }).click();
  await expect(page.locator("#catalogCount")).toHaveText("67");
  await page.getByRole("button", { name: "검색어 “공격형” 제거" }).click();
  await expect(page.locator("#catalogSearchInput")).toHaveValue("");
  await page.locator('[data-query-chip-key="catalog-series"]').click();
  await expect(page.locator("#catalogSeriesFilter")).toHaveAttribute("data-scope", "all");
});

test("P1 search exposes every scope and opens an exact character or Bey", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 750 });
  await page.goto(`/#search?q=${encodeURIComponent("강타")}&scope=character`);
  const scopes = page.locator("#searchResultsSearchScope");
  await expect(scopes.getByRole("button", { name: "만화 / 도서" })).toBeInViewport();
  await expect(scopes.getByRole("button", { name: "방영" })).toBeInViewport();
  await expect(page.locator("#globalGrid")).toHaveCSS("border-top-width", "1px");
  await expect(page.locator("#globalGrid .search-result-item").first()).toHaveCSS("border-left-width", "0px");
  await page.locator('#globalGrid [data-character-id="CHARACTER-METAL-FIGHT-KANG-TA"]').click();
  await expect(page.getByRole("dialog", { name: "강타" })).toBeVisible();
  await page.locator("#modalClose").click();
  await expect(page.locator("#searchResultsSearchInput")).toHaveValue("강타");
  await page.goto(`/#anime-character?season=metal-fight&q=${encodeURIComponent("강타")}`);
  const bey = page.getByRole("link", { name: "스톰 페가시스", exact: true });
  const characterCard = page.locator('[data-anime-character-card="강타"]');
  await expect(characterCard).toHaveCSS("border-left-width", "1px");
  await expect(characterCard.locator(".anime-character-beys")).toHaveCSS("border-top-width", "0px");
  await expect(bey).toHaveCSS("text-decoration-line", "none");
  await bey.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "스톰 페가시스 105RF" })).toBeVisible();
});

test("P1 desktop catalog sidebar updates the existing route and query without changing the engine", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Desktop sidebar is shown at desktop viewport widths.");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#toy-catalog?scope=bey&series=x");
  const rail = page.locator(".catalog-filter-rail");
  const grid = page.locator("#catalogGrid");
  await expect(rail).toBeVisible();
  await expect(rail.locator("[data-rail-option]")).not.toHaveCount(0);
  await expect(rail.locator('[data-rail-option="series"][data-rail-value="x"]')).toHaveAttribute("aria-pressed", "true");
  await expect(grid.locator(".catalog-card").first()).toBeVisible();
  const geometry = await page.evaluate(() => {
    const a = document.querySelector(".catalog-filter-rail").getBoundingClientRect();
    const b = document.querySelector("#catalogGrid").getBoundingClientRect();
    return { leftRail: a.left, rightRail: a.right, gridLeft: b.left };
  });
  expect(geometry.rightRail).toBeLessThan(geometry.gridLeft);
  await rail.locator('[data-rail-option="type"][data-rail-value="공격형"]').click();
  await expect.poll(() => page.locator("#catalogSearchInput").inputValue()).toContain("공격형");
  await expect(rail.locator('[data-rail-option="type"][data-rail-value="공격형"]')).toHaveAttribute("aria-pressed", "true");
  await rail.locator('[data-rail-option="scope"][data-rail-value="parts"]').click();
  await expect(page.locator("#catalogSearchScope")).toHaveAttribute("data-scope", "parts");
  await expect(page.locator("#catalogSearchInput")).toHaveValue("공격형");
  await rail.locator('[data-rail-option="type"][data-rail-value=""]').click();
  await expect(page.locator("#catalogSearchInput")).toHaveValue("");
});

test("P1 mobile catalog keeps its two-column grid and existing filter sheet", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile catalog presentation.");
  await page.goto("/#toy-catalog?scope=bey&series=x");
  await expect(page.locator(".catalog-filter-rail")).toBeHidden();
  await expect(page.locator("#mobileCatalogFilterOpen")).toBeVisible();
  const columns = await page.locator("#catalogGrid").evaluate(element =>
    getComputedStyle(element).gridTemplateColumns.split(" ").length);
  expect(columns).toBe(2);
  await page.locator("#mobileCatalogFilterOpen").click();
  await expect(page.locator("#mobileCatalogFilters")).toBeVisible();
  await page.locator("[data-mobile-filter-close]").last().click();
  await expect(page.locator("#mobileCatalogFilters")).toBeHidden();
});

test("catalog battle type filters match X types and preserve the name search", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile";
  await page.goto("/#toy-catalog?scope=bey&series=x");
  const grid = page.locator("#catalogGrid");
  const input = page.locator("#catalogSearchInput");
  const controls = page.locator(mobile ? "#mobileCatalogFilters" : ".catalog-filter-rail");
  const group = controls.locator(mobile ? '[data-mobile-filter-group="type"]' : '[data-rail-group="type"]');
  const applyType = async name => {
    if (mobile) await page.locator("#mobileCatalogFilterOpen").click();
    await group.getByRole("button", { name, exact: true }).click();
    if (mobile) await controls.locator("[data-mobile-filter-apply]").click();
  };

  await applyType("공격형");
  await expect(input).toHaveValue("공격형");
  await expect(grid.locator('[data-id="BEY-X-BX-53-AERO-PEGASUS-3-70A"]')).toBeVisible();
  await expect(grid.locator('[data-id="BEY-X-BX-53-KNIGHT-SHIELD-VERSION-2-0-3-80N"]')).toHaveCount(0);
  await expect(grid.getByText("크로코 트레드 TQ 5-50GN", { exact: true })).toHaveCount(0);

  await input.fill("크로코 트레드 디펜스형");
  await expect(grid.getByText("크로코 트레드 TQ 5-50GN", { exact: true })).toHaveCount(3);
  if (mobile) await page.locator("#mobileCatalogFilterOpen").click();
  await expect(group.getByRole("button", { name: "방어형", exact: true })).toHaveAttribute("aria-pressed", "true");
  if (mobile) await controls.locator(".mobile-filter-sheet__close").click();

  await applyType("공격형");
  await expect(input).toHaveValue("크로코 트레드 공격형");
  await expect(page.locator("#catalogCount")).toHaveText("0");
  await applyType("전체");
  await expect(input).toHaveValue("크로코 트레드");
  await expect(grid.getByText("크로코 트레드 TQ 5-50GN", { exact: true })).toHaveCount(3);
});

test("catalog keeps card heights consistent and identifies same-name editions", async ({ page }) => {
  await page.goto("/#toy-catalog?scope=bey&series=x");
  const grid = page.locator("#catalogGrid");
  const picturedCard = grid.locator(".catalog-card").filter({ has: page.locator("img") }).first();
  const imagelessCard = grid.locator(".catalog-card").first();
  await expect(picturedCard).toBeVisible();
  await expect(imagelessCard.locator("img")).toHaveCount(0);
  expect((await imagelessCard.boundingBox()).height).toBeCloseTo((await picturedCard.boundingBox()).height, 1);

  for (const code of ["CX-19-01", "CX-19-02", "CX-19-03"]) {
    const card = grid.locator(`[data-id="BEY-X-${code}-CROCO-TREAD-TQ-5-50GN"]`);
    await expect(card.getByText(code, { exact: true })).toBeVisible();
    await expect(card.getByRole("button", { name: `크로코 트레드 TQ 5-50GN ${code} 상세 보기` })).toBeVisible();
  }
});

test("P1 media pages share links while preserving the existing content types", async ({ page }, testInfo) => {
  await page.goto("/#anime-character");
  const characters = page.locator(".anime-panel .media-section-tabs");
  await expect(characters).toBeVisible();
  await expect(page.locator("#animeCharacterGrid .anime-character-card").first()).toBeVisible();
  const columns = await page.locator("#animeCharacterGrid").evaluate(element =>
    getComputedStyle(element).gridTemplateColumns.split(" ").length);
  if (testInfo.project.name === "desktop") expect(columns).toBeGreaterThanOrEqual(3);
  else expect(columns).toBe(1);
  await characters.getByRole("link", { name: "방영목록" }).click();
  await expect(page).toHaveURL(/#anime-episode/);
  await expect(page.locator(".anime-episodes-panel .media-section-tabs")).toBeVisible();
  await expect(page.locator(".anime-episode-row").first()).toBeVisible();
  await page.locator(".anime-episodes-panel .media-section-tabs").getByRole("link", { name: "등장인물" }).click();
  await expect(page.locator(".anime-character-card").first()).toBeVisible();
});

test("P1 mobile release and episode rows share one table surface", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile list presentation.");
  for (const [route, selector] of [
    ["/#toy-release", ".release-product-row"],
    ["/#anime-episode", ".anime-episode-row"]
  ]) {
    await page.goto(route);
    const row = page.locator(selector).first();
    await expect(row).toBeVisible();
    const section = page.locator(".table-list-section").filter({ has: page.locator(selector) });
    await expect(section).toHaveCSS("border-top-width", "1px");
    await expect(section).toHaveCSS("border-bottom-width", "1px");
    await expect(section).toHaveCSS("box-shadow", "none");
    await expect(row).toHaveCSS("border-top-width", "0px");
    await expect(row).toHaveCSS("border-bottom-width", "0px");
    await expect(row).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(row.locator("..")).toHaveCSS("border-top-width", "0px");
    const height = (await row.boundingBox()).height;
    expect(height).toBeGreaterThanOrEqual(44);
    expect(height).toBeLessThanOrEqual(selector === ".release-product-row" ? 68 : 52);
  }
});

test("catalog detail photos sit beside wide modals and above descriptions in narrow modals", async ({ page }, testInfo) => {
  const desktop = testInfo.project.name === "desktop";
  await page.setViewportSize(desktop ? { width: 1440, height: 900 } : { width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const content = page.locator("#detailModal[open] .catalog-detail-content");
  for (const id of ["BEY-X-BX-04-KNIGHT-SHIELD-3-80N", "PART-X-BIT-T"]) {
    await page.goto(`/#${id}`);
    await expect(page.locator("#detailModal[open]")).toHaveAttribute("data-detail-id", id);
    const image = content.locator(".catalog-detail-visual img");
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    const { photo, title, tags, description, body, frame, overflow } = await content.evaluate(element => {
      const rect = selector => element.querySelector(selector).getBoundingClientRect().toJSON();
      const scroll = element.closest(".modal-scroll-area");
      return {
        photo: rect(".catalog-detail-visual img"), title: rect(".modal-name"), tags: rect(".modal-slot-tags"),
        description: rect(".modal-description-region"), body: rect(".modal-body-block"),
        frame: element.getBoundingClientRect().toJSON(), overflow: scroll.scrollWidth - scroll.clientWidth
      };
    });
    expect(overflow).toBeLessThanOrEqual(1);
    expect(photo.height).toBeCloseTo(photo.width, 0);
    if (desktop) {
      expect(photo.width).toBe(224);
      expect(photo.top).toBeCloseTo(title.top, 0);
      expect(photo.right).toBeCloseTo(frame.right, 0);
      expect(photo.left - body.right).toBeGreaterThanOrEqual(23);
    } else {
      expect(photo.width).toBeCloseTo(172, 0);
      expect(photo.left + photo.width / 2).toBeCloseTo(frame.left + frame.width / 2, 0);
      expect(photo.top).toBeGreaterThanOrEqual(tags.bottom);
      expect(photo.bottom).toBeLessThanOrEqual(body.top);
      if (id.startsWith("PART-")) expect(photo.bottom).toBeLessThanOrEqual(description.top);
    }
  }
});

test("Bey, part, product and rare-prize details share the catalog layout", async ({ page }, testInfo) => {
  if (testInfo.project.name === "desktop") await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const detail = page.locator("#detailModal");
  const layoutFor = async id => {
    await page.goto("/#" + id);
    const dialog = page.locator(`#detailModal[open][data-detail-id="${id}"]`);
    await expect(dialog.getByRole("button", { name: "상세 닫기" })).toBeVisible();
    return dialog.locator(".modal-inner--catalog-detail").evaluate(element => ({
      width: element.offsetWidth,
      height: element.offsetHeight,
      titleStyle: getComputedStyle(element.querySelector(".modal-name")).fontSize,
      scrollLayout: getComputedStyle(element.querySelector(".modal-scroll-area")).display
    }));
  };
  const beyLayout = await layoutFor("BEY-X-BX-04-KNIGHT-SHIELD-3-80N");
  expect(await layoutFor("PRODUCT-X-BX-04")).toEqual(beyLayout);
  await expect(detail.locator(".product-composition-list")).toHaveClass(/bey-relation-list/);
  await expect(detail.locator(".catalog-detail-visual")).toHaveCount(0);
  expect(await layoutFor("PART-X-RATCHET-6-70")).toEqual(beyLayout);
  const partImage = detail.locator(".catalog-detail-visual img");
  await expect(partImage).toHaveAttribute("src", /part-x-ratchet-6-70\.webp/);
  await expect.poll(() => partImage.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect(detail.locator(".stat-block.bey-relation-section")).toContainText("높이");
  expect((await partImage.boundingBox()).y).toBeLessThan((await detail.locator(".stat-block").boundingBox()).y);

  const prizeId = "PRODUCT-X-BX-00-COBALT-DRAKE-4-60F";
  expect(await layoutFor(prizeId)).toEqual(beyLayout);
  await detail.getByRole("button", { name: "역대 레어 베이 겟 상품 보기" }).click();
  await expect(detail).toHaveAccessibleName("레어 베이 겟 목록");
  await expect(detail.locator(".rare-bey-get-list-section .bey-relation-list").first()).toBeVisible();
  await expect(detail.locator(".rare-bey-get-list-item .detail-badge-secondary").first()).toBeVisible();
  await expect(detail.locator(".rare-bey-get-list-item").first()).not.toContainText("·");
  await detail.locator(`.rare-bey-get-list-link[data-product-id="${prizeId}"]`).click();
  await expect(detail).toHaveAttribute("data-detail-id", prizeId);
  await detail.getByRole("button", { name: "레어 베이 겟 목록으로 돌아가기" }).click();
  await expect(detail).toHaveAccessibleName("레어 베이 겟 목록");
  await detail.getByRole("button", { name: "제품으로 돌아가기" }).click();
  await expect(detail).toHaveAttribute("data-detail-id", prizeId);

  await page.goto("/#rare-bey-get-list?region=jp&series=x");
  await expect(detail.getByRole("heading", { name: /^현행 경품/ })).toBeVisible();
  await expect(detail.getByRole("heading", { name: /^종료 경품/ })).toBeVisible();

  await page.goto("/#TOOLS-X-WINDER-LAUNCHER");
  await expect(detail.locator(".modal-inner--compact")).toHaveCSS("height", "380px");
});

test("P1 catalog rail reflects hash-only query restoration with unchanged series and scope", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Desktop filter rail state.");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#toy-catalog?scope=bey&series=x&q=%EA%B3%B5%EA%B2%A9%ED%98%95");
  const rail = page.locator(".catalog-filter-rail");
  await expect(rail.locator('[data-rail-option="type"][data-rail-value="공격형"]')).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => { window.location.hash = "#toy-catalog?scope=bey&series=x&q=%EB%B0%A9%EC%96%B4%ED%98%95"; });
  await expect(page.locator("#catalogSearchInput")).toHaveValue("방어형");
  await expect(rail.locator('[data-rail-option="type"][data-rail-value="방어형"]')).toHaveAttribute("aria-pressed", "true");
  await expect(rail.locator('[data-rail-option="type"][data-rail-value="공격형"]')).toHaveAttribute("aria-pressed", "false");
});

test("P1 compact home has no preview theme control or horizontal overflow", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Narrow viewport layout.");
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await expect(page.locator(".overview-search")).toBeVisible();
  await expect(page.locator(".sport-theme-switch, [data-preview-mode]")).toHaveCount(0);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
