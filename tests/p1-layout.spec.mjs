import { dismissDetail } from "./helpers/ui-assertions.mjs";
import { expect, test } from "@playwright/test";

test("P1 home exposes search and recent releases and can be reached from the shared menu", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile";
  const nav = page.locator(mobile ? ".mobile-bottom-nav" : ".topbar-primary-nav");
  const home = nav.locator("[data-sidebar-home]");
  await page.goto("/");
  await expect(home).toHaveAttribute("aria-current", "page");
  const recent = page.getByRole("region", { name: "최근 발매" });
  await expect(recent.getByRole("link")).toHaveCount(3);
  await expect(page.locator(".overview-hero, .overview-quick-links, .overview-series, .brand-mark")).toHaveCount(0);
  const release = recent.getByRole("link").first();
  const releaseAddress = await release.getAttribute("href");
  await release.click();
  await expect(page.locator("#detailModal[open]")).toBeVisible();
  expect(await page.evaluate(() => window.location.hash)).toBe(releaseAddress);
  await dismissDetail(page);
  await expect(recent).toBeVisible();
  await expect(page).toHaveURL(/\/$/);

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
  const sheet = page.getByRole("dialog", { name: "필터", exact: true });
  await expect(sheet.getByRole("button", { name: "4D", exact: true })).toBeHidden();
  await expect(sheet.getByRole("button", { name: "베이직라인", exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: "어택형", exact: true }).click();
  await sheet.getByRole("button", { name: "필터 적용" }).click();
  await expect(page.locator("#catalogCount")).toHaveText("67");
  await page.getByRole("button", { name: "필터 “어택형” 제거" }).click();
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
  await expect(page.locator("#globalGrid")).toHaveCSS("border-top-width", "0px");
  await expect(page.locator("#globalGrid .search-result-item").first()).toHaveCSS("border-left-width", "0px");
  await page.locator('#globalGrid [data-character-id="CHARACTER-METAL-FIGHT-KANG-TA"]').click();
  await expect(page.getByRole("dialog", { name: "강타" })).toBeVisible();
  await dismissDetail(page);
  await expect(page.locator("#searchResultsSearchInput")).toHaveValue("강타");
  await page.goto(`/#anime-character?season=metal-fight&q=${encodeURIComponent("강타")}`);
  const bey = page.getByRole("link", { name: "스톰 페가시스", exact: true });
  const characterCard = page.locator('[data-anime-character-card="강타"]');
  await expect(characterCard).toHaveCSS("border-left-width", "1px");
  await expect(characterCard.getByText("사용 베이", { exact: true })).toHaveCount(0);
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
    return { leftRail: a.left, rightRail: a.right, gridLeft: b.left, pageLeft: document.querySelector(".catalog-panel").getBoundingClientRect().left };
  });
  expect(geometry.leftRail).toBeCloseTo(geometry.pageLeft, 0);
  expect(geometry.leftRail).toBeGreaterThanOrEqual(16);
  expect(geometry.rightRail).toBeLessThan(geometry.gridLeft);
  await expect(rail).toHaveCSS("border-top-width", "1px");
  await expect(rail.getByRole("button", {name:"초기화"})).toBeVisible();
  const type = rail.locator('[data-rail-group="type"]');
  await type.getByRole("button", { name: "어택형" }).click();
  await expect(page).toHaveURL(/type=attack/);
  await expect(type.getByRole("button", { name: "어택형" })).toHaveAttribute("aria-pressed", "true");
  await rail.locator('[data-rail-option="scope"][data-rail-value="parts"]').click();
  await expect(page.locator("#catalogSearchScope")).toHaveAttribute("data-scope", "parts");
  await expect(page).toHaveURL(/type=attack/);
  await type.getByRole("button", { name: "전체", exact: true }).click();
  await expect(page).not.toHaveURL(/type=attack/);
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
  const crocoTreadCards = grid.getByRole("button", { name: /^크로코 트레드 TQ 5-50GN CX-19-0[1-3] 상세 보기$/ });
  const input = page.locator("#catalogSearchInput");
  const controls = page.locator(mobile ? "#mobileCatalogFilters" : ".catalog-filter-rail");
  const group = controls.locator(mobile ? '[data-mobile-filter-group="type"]' : '[data-rail-group="type"]');
  const applyType = async name => {
    if (mobile) await page.locator("#mobileCatalogFilterOpen").click();
    await group.getByRole("button", { name, exact: true }).click();
    if (mobile) await controls.locator("[data-mobile-filter-apply]").click();
  };

  await applyType("어택형");
  await expect(input).toHaveValue("");
  await expect(grid.locator('[data-id="BEY-X-BX-53-AERO-PEGASUS-3-70A"]')).toBeVisible();
  await expect(grid.locator('[data-id="BEY-X-BX-53-KNIGHT-SHIELD-VERSION-2-0-3-80N"]')).toHaveCount(0);
  await expect(crocoTreadCards).toHaveCount(0);

  await applyType("디펜스형");
  await input.fill("크로코 트레드");
  await expect(crocoTreadCards).toHaveCount(3);
  if (mobile) await page.locator("#mobileCatalogFilterOpen").click();
  await expect(group.getByRole("button", { name: "디펜스형", exact: true })).toHaveAttribute("aria-pressed", "true");
  if (mobile) await controls.locator(".mobile-filter-sheet__close").click();

  await applyType("어택형");
  await expect(input).toHaveValue("크로코 트레드");
  await expect(page.locator("#catalogCount")).toHaveText("0");
  await applyType("전체");
  await expect(input).toHaveValue("크로코 트레드");
  await expect(crocoTreadCards).toHaveCount(3);
});

test("catalog classifies 4D systems and X lines independently of name search", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile";
  const controls = page.locator(mobile ? "#mobileCatalogFilters" : ".catalog-filter-rail");
  const group = id => controls.locator(`[data-catalog-filter-group="${id}"]`);
  const openFilters = async () => {
    if (mobile) await page.locator("#mobileCatalogFilterOpen").click();
  };
  const applyFilters = async () => {
    if (mobile) await controls.locator("[data-mobile-filter-apply]").click();
  };
  const input = page.locator("#catalogSearchInput");
  const grid = page.locator("#catalogGrid");
  const achilles = grid.locator('[data-id="BEY-BURST-B-105-Z-ACHILLES-11-XT"]');
  const pegasis = grid.locator('[data-id="BEY-METAL-FIGHT-BB-105-BIG-BANG-PEGASIS-FD"]');

  await page.goto("/#toy-catalog?q=제트+아킬레스");
  await expect(achilles).toBeVisible();
  await openFilters();
  await expect(controls.getByRole("heading", { name: "필터", exact: true })).toBeVisible();
  await expect(group("series").locator("button")).toHaveText(["전체", "탑블레이드", "메탈파이트", "버스트", "X"]);
  await expect(controls.locator("details")).toHaveCount(0);
  for (const id of ["system", "line", "type", "spin"]) await expect(group(id)).toBeHidden();
  await group("scope").getByRole("button", { name: "베이", exact: true }).click();
  await expect(group("type")).toBeVisible();
  await expect(group("spin")).toBeVisible();
  await group("series").getByRole("button", { name: "메탈파이트", exact: true }).click();
  const system = group("system");
  await expect(system.locator("h4, legend")).toHaveText("시스템");
  await expect(group("line")).toBeHidden();
  await system.getByRole("button", { name: "4D", exact: true }).click();
  await applyFilters();
  await expect(page).toHaveURL(/system=4d/);
  await expect(input).toHaveValue("제트 아킬레스");
  await expect(page.locator("#catalogCount")).toHaveText("0");
  await expect(achilles).toHaveCount(0);

  const payload = await (await page.request.get("/data/runtime/series/metal-fight.json")).json();
  const fourD = new Set(payload.beyItems.filter(item => item.structure === "4d").map(item => item.id));
  await input.fill("");
  await expect(page.locator("#catalogCount")).toHaveText(String(fourD.size));
  const displayedIds = await grid.locator("[data-id]").evaluateAll(cards => cards.map(card => card.dataset.id));
  expect(displayedIds.length).toBeGreaterThan(0);
  expect(displayedIds.every(id => fourD.has(id))).toBe(true);

  await input.fill("빅뱅 페가시스");
  await expect(pegasis).toBeVisible();
  await page.reload();
  await expect(pegasis).toBeVisible();
  await expect(page.locator('[data-query-chip-key="catalog-facet:system"]')).toContainText("4D");

  await openFilters();
  await group("series").getByRole("button", { name: "X", exact: true }).click();
  await expect(system).toBeHidden();
  const line = group("line");
  await expect(line.locator("h4, legend")).toHaveText("라인");
  await line.getByRole("button", { name: "유니크라인" }).click();
  await applyFilters();
  await expect(page).toHaveURL(/series=x.*line=unique/);
  await expect(page).not.toHaveURL(/system=4d/);
  await input.fill("BX-53");
  await expect(grid.locator('[data-id="BEY-X-BX-53-AERO-PEGASUS-3-70A"]')).toBeVisible();

  await openFilters();
  await group("scope").getByRole("button", { name: "장비", exact: true }).click();
  for (const id of ["system", "line", "type", "spin"]) await expect(group(id)).toBeHidden();
  await applyFilters();
  await expect(page).not.toHaveURL(/line=unique/);
});

test("catalog uses Burst layer systems and series-specific battle type labels", async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === "mobile";
  const controls = page.locator(mobile ? "#mobileCatalogFilters" : ".catalog-filter-rail");
  const group = id => controls.locator(`[data-catalog-filter-group="${id}"]`);
  const typeOptions = () => group("type").locator("button:visible");
  const modern = ["전체", "어택형", "디펜스형", "스태미나형", "밸런스형"];
  const classic = ["전체", "공격형", "방어형", "지구형", "균형형"];
  await page.goto("/#toy-catalog?scope=bey&series=metal+fight");
  if (mobile) await page.locator("#mobileCatalogFilterOpen").click();
  await expect(typeOptions()).toHaveText(classic);
  await group("series").getByRole("button", { name: "버스트", exact: true }).click();
  await expect(typeOptions()).toHaveText(modern);
  await expect(group("system").locator("button:visible")).toHaveText([
    "전체", "싱글레이어", "듀얼레이어", "갓레이어", "초제트레이어", "진검레이어", "슈퍼킹레이어", "DB레이어"
  ]);
  await group("system").getByRole("button", { name: "갓레이어", exact: true }).click();
  await group("type").getByRole("button", { name: "어택형", exact: true }).click();
  if (mobile) await controls.locator("[data-mobile-filter-apply]").click();
  await expect(page).toHaveURL(/series=burst.*system=god.*type=attack/);
  await expect(page.getByRole("button", { name: "필터 “갓레이어” 제거" })).toBeVisible();
  await expect(page.getByRole("button", { name: "필터 “어택형” 제거" })).toBeVisible();
  await page.reload();
  const grid = page.locator("#catalogGrid");
  await expect(grid.locator('[data-id="BEY-BURST-B-73-GOD-VALKYRIE-6V-RB"]')).toBeVisible();
  await expect(grid.locator('[data-id="BEY-BURST-B-48-XENO-XCALIBUR-M-I"]')).toHaveCount(0);

  if (mobile) await page.locator("#mobileCatalogFilterOpen").click();
  await group("scope").getByRole("button", { name: "부품", exact: true }).click();
  if (mobile) await controls.locator("[data-mobile-filter-apply]").click();
  await expect(grid.locator('[data-id="PART-BURST-GODLAYER-GOD-VALKYRIE"]')).toBeVisible();
  await expect(grid.locator('[data-id="PART-BURST-DRIVER-REBOOT"]')).toHaveCount(0);

  if (mobile) await page.locator("#mobileCatalogFilterOpen").click();
  await group("series").getByRole("button", { name: "X", exact: true }).click();
  await expect(group("system")).toBeHidden();
  await expect(typeOptions()).toHaveText(modern);
  if (mobile) await controls.locator("[data-mobile-filter-apply]").click();
  await expect(page).toHaveURL(/series=x.*type=attack/);
  await expect(page).not.toHaveURL(/system=god/);
});

test("catalog keeps card heights consistent and identifies same-name editions", async ({ page }) => {
  await page.goto("/#toy-catalog?scope=bey&series=x");
  const grid = page.locator("#catalogGrid");
  const picturedCard = grid.locator(".catalog-card").filter({ has: page.locator("img") }).first();
  const imagelessCard = grid.locator(".catalog-card").filter({ hasNot: page.locator("img") }).first();
  await expect(picturedCard).toBeVisible();
  await expect(imagelessCard.locator("img")).toHaveCount(0);
  expect((await imagelessCard.boundingBox()).height).toBeCloseTo((await picturedCard.boundingBox()).height, 1);

  for (const code of ["CX-19-01", "CX-19-02", "CX-19-03"]) {
    const card = grid.locator(`[data-id="BEY-X-${code}-CROCO-TREAD-TQ-5-50GN"]`);
    await expect(card.locator(".catalog-card-title")).toHaveText("크로코 트레드");
    await expect(card.locator(".card-name")).toHaveText(`크로코 트레드 ${code}`);
    await expect(card.getByText(code, { exact: true })).toBeVisible();
    await expect(card.getByRole("button", { name: `크로코 트레드 TQ 5-50GN ${code} 상세 보기` })).toBeVisible();
  }
});

test("cards use available width without moving the desktop catalog rail into the grid", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Resize the desktop browser across layout breakpoints.");
  for (const [route, grid, widths] of [
    ["/#toy-catalog?scope=bey&series=x", "#catalogGrid", [[393, 2], [639, 2], [640, 3], [1279, 4], [1280, 4], [1920, 4]]],
    ["/#anime-character", "#animeCharacterGrid", [[393, 2], [540, 2], [1024, 3], [1440, 4], [1920, 4]]]
  ]) {
    await page.goto(route);
    await expect(page.locator(grid).locator(".category-card").first()).toBeVisible();
    for (const [width, columns] of widths) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.locator(grid).evaluate(element =>
        getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(columns);
      if (grid === "#catalogGrid" && width >= 1024) {
        const rail = await page.locator(".catalog-filter-rail").boundingBox();
        const cards = await page.locator(grid).boundingBox();
        expect(rail.x + rail.width).toBeLessThan(cards.x);
      }
    }
  }
});

test("character cards open the exact media Bey and restore the selected season", async ({ page }) => {
  const route = "/#anime-character?season=metal-fight-2";
  await page.goto(route);
  const card = page.locator('[data-anime-character-card="챠우싱"]');
  await expect(card.getByText("사용 베이", { exact: true })).toHaveCount(0);
  await expect(card.locator(".anime-character-bey-list")).toHaveCSS("height", "28px");
  const badge = card.getByRole("link", { name: "비르고", exact: true });
  await expect(badge).toHaveAttribute("href", "#MEDIA-BEY-VIRGO-ED145ES");
  await badge.click();
  const modal = page.getByRole("dialog", { name: "비르고 ED145ES" });
  await expect(modal).toBeVisible();
  await expect(modal.getByText("미발매")).toBeVisible();
  await page.reload();
  await expect(modal).toBeVisible();
  await dismissDetail(page);
  await expect(page).toHaveURL(/#anime-character\?season=metal-fight-2/);
  await expect(badge).toBeVisible();
  const unresolved = page.locator('[data-anime-character-card="노와구마"]');
  const plainBadge = unresolved.getByText("로크 오르소");
  await expect(plainBadge).toBeVisible();
  await expect(unresolved.getByRole("link", { name: "로크 오르소" })).toHaveCount(0);
  const badgeSurface = chip => chip.evaluate(element => {
    const style = getComputedStyle(element);
    return [style.backgroundColor, style.border, style.borderRadius, style.color, style.padding, style.textDecorationLine];
  });
  await page.mouse.move(0, 0);
  expect(await badgeSurface(badge)).toEqual(await badgeSurface(plainBadge));
});

test("P1 media pages share links while preserving the existing content types", async ({ page }, testInfo) => {
  await page.goto("/#anime-character");
  const characters = page.locator(".anime-panel .category-section-tabs");
  await expect(characters).toBeVisible();
  await expect(page.locator("#animeCharacterGrid .anime-character-card").first()).toBeVisible();
  const columns = await page.locator("#animeCharacterGrid").evaluate(element =>
    getComputedStyle(element).gridTemplateColumns.split(" ").length);
  if (testInfo.project.name === "desktop") expect(columns).toBeGreaterThanOrEqual(3);
  else expect(columns).toBe(2);
  await characters.getByRole("link", { name: "방영목록" }).click();
  await expect(page).toHaveURL(/#anime-episode/);
  await expect(page.locator(".anime-episodes-panel .category-section-tabs")).toBeVisible();
  await expect(page.locator(".anime-episode-row").first()).toBeVisible();
  await page.locator(".anime-episodes-panel .category-section-tabs").getByRole("link", { name: "등장인물" }).click();
  await expect(page.locator(".anime-character-card").first()).toBeVisible();
});

test("catalog and release section tabs navigate in both directions and identify the current page", async ({ page }) => {
  await page.goto("/#toy-catalog?scope=bey&series=x");
  const catalogTabs = page.locator(".catalog-panel").getByRole("navigation", { name: "완구 메뉴" });
  const releaseTabs = page.locator(".release-panel").getByRole("navigation", { name: "완구 메뉴" });
  await expect(catalogTabs).toBeInViewport();
  await expect(catalogTabs.getByRole("link", { name: "도감" })).toHaveAttribute("aria-current", "page");
  await catalogTabs.getByRole("link", { name: "발매목록" }).click();
  await expect(page).toHaveURL(/#toy-release$/);
  await expect(releaseTabs).toBeInViewport();
  await expect(releaseTabs.getByRole("link", { name: "발매목록" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".release-product-row").first()).toBeVisible();
  await releaseTabs.getByRole("link", { name: "도감" }).click();
  await expect(page).toHaveURL(/#toy-catalog/);
  await expect(catalogTabs.getByRole("link", { name: "도감" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#catalogGrid .catalog-card").first()).toBeVisible();
  await page.goBack();
  await expect(releaseTabs.getByRole("link", { name: "발매목록" })).toBeVisible();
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
    await expect(section).toHaveCSS("border-top-width", "0px");
    await expect(section).toHaveCSS("border-bottom-width", "0px");
    await expect(section).toHaveCSS("box-shadow", "none");
    await expect(row).toHaveCSS("border-top-width", "0px");
    await expect(row).toHaveCSS("border-bottom-width", "1px");
    await expect(section.locator(selector).last()).toHaveCSS("border-bottom-width", "0px");
    await expect(row).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(row.locator("..")).toHaveCSS("border-top-width", "0px");
    const height = (await row.boundingBox()).height;
    expect(height).toBeGreaterThanOrEqual(44);
    expect(height).toBeLessThanOrEqual(selector === ".release-product-row" ? 76 : 64);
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
    if (desktop) {
      expect(photo.height).toBeCloseTo(photo.width, 0);
      expect(photo.width).toBe(224);
      expect(photo.top).toBeCloseTo(title.top, 0);
      expect(photo.right).toBeCloseTo(frame.right, 0);
      expect(photo.left - body.right).toBeGreaterThanOrEqual(23);
    } else {
      expect(Math.abs(frame.left - (page.viewportSize().width - frame.right))).toBeLessThanOrEqual(1);
      expect(photo.width).toBeGreaterThan(130);
      expect(photo.right).toBeLessThanOrEqual(title.left);
      expect(photo.right).toBeLessThanOrEqual(tags.left);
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
    await expect(dialog.getByRole("button", { name: testInfo.project.name === "mobile" ? "상세 시트 접기" : "상세 닫기" })).toBeVisible();
    const shell = dialog.locator(".modal-inner--catalog-detail");
    const { height } = await shell.boundingBox();
    expect(height).toBeGreaterThan(120);
    expect(height).toBeLessThanOrEqual(680);
    return shell.evaluate(element => ({
      width: element.offsetWidth,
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

  expect(await layoutFor("TOOLS-X-WINDER-LAUNCHER")).toEqual(beyLayout);
});

test("P1 catalog rail restores filter and search independently from the hash", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Desktop filter rail state.");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#toy-catalog?scope=bey&series=x&type=attack");
  const rail = page.locator(".catalog-filter-rail");
  await expect(rail.locator('[data-rail-option="type"][data-rail-value="attack"]')).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => { window.location.hash = "#toy-catalog?scope=bey&series=x&type=defense&q=크로코"; });
  await expect(page.locator("#catalogSearchInput")).toHaveValue("크로코");
  await expect(rail.locator('[data-rail-option="type"][data-rail-value="defense"]')).toHaveAttribute("aria-pressed", "true");
  await expect(rail.locator('[data-rail-option="type"][data-rail-value="attack"]')).toHaveAttribute("aria-pressed", "false");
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
