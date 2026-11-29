import { expect, test } from "@playwright/test";

const resultIds = page => page.locator("#globalGrid .search-result-item").evaluateAll(items => items.map(item =>
  item.dataset.id || item.dataset.productId || item.dataset.toolsId || item.dataset.bookId || item.dataset.gameId || item.dataset.animeIndex
));

test("search rows show only the name and kind and still open details", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const rowStyle = row => row.evaluate(element => {
    const kind = element.querySelector(".search-result-kind");
    const title = element.querySelector("strong");
    const rowRect = element.getBoundingClientRect();
    const kindRect = kind.getBoundingClientRect();
    const titleRect = title.getBoundingClientRect();
    return {
      leadingInset: kindRect.left - rowRect.left,
      labelGap: titleRect.left - kindRect.right,
      badgeHeight: kindRect.height,
      badgeBackground: getComputedStyle(kind).backgroundColor,
      titleSize: getComputedStyle(title).fontSize
    };
  });
  await page.goto("/");
  const input = page.locator("#overviewSearchInput");
  await input.click();
  await expect(input).toHaveAttribute("data-search-input-bound", "true");
  await input.fill("BX-53");
  const preview = page.locator("#overviewSearchInputPreview");
  const previewRow = preview.locator(".search-preview-item").first();
  await expect(previewRow.locator(".search-result-snippet")).toBeVisible();
  const metadata = await preview.locator(".search-result-snippet").evaluateAll(snippets => snippets.map(snippet => [...snippet.children].map(field => field.textContent)));
  expect(metadata.every(fields => fields.length > 0 && fields.length <= 2 && fields.every(field => !field.includes("·")))).toBe(true);
  const previewStyle = await rowStyle(previewRow);
  await preview.getByRole("button", { name: "전체 검색결과 보기" }).click();
  const rows = page.locator("#globalGrid .search-result-item");
  await expect(rows).toHaveCount(4);
  for (const row of await rows.all()) {
    await expect(row.locator(":scope > *")).toHaveCount(2);
    await expect(row.locator(":scope > :first-child")).toHaveClass("search-result-kind");
    await expect(row.locator("strong")).toBeVisible();
    await expect(row.locator(".search-result-snippet")).toHaveCount(0);
    expect(await rowStyle(row)).toEqual(previewStyle);
  }
  await rows.filter({ hasText: "올인원 세트" }).click();
  await expect(page.getByRole("dialog", { name: "올인원 세트" })).toBeVisible();
});

test("search results load the existing image preview on hover and preserve direct activation", async ({ page }, testInfo) => {
  const requestedSeries = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname.endsWith("/data/runtime/series/x.json")) requestedSeries.push(request.url());
  });
  await page.goto("/#search?q=6-70&scope=parts");
  const part = page.locator('#globalGrid [data-id="PART-X-RATCHET-6-70"]');
  const imagePreview = page.locator(".link-image-preview");
  await expect(part).toBeVisible();
  expect(requestedSeries).toHaveLength(0);
  if (testInfo.project.name === "desktop") {
    await part.hover();
    await expect(imagePreview).toBeVisible();
    await expect(imagePreview.locator("img")).toHaveAttribute("src", /\/part-x-ratchet-6-70\.webp\?v=/);
    expect(requestedSeries).toHaveLength(1);
    await page.locator("#searchResultsSearchInput").hover();
    await expect(imagePreview).toBeHidden();
    await part.focus();
    await expect(imagePreview).toBeVisible();
  }
  await part.click();
  await expect(page.getByRole("dialog", { name: "6-70" })).toBeVisible();
  await expect(imagePreview).toBeHidden();
});

test("empty global search shows an idle prompt instead of result items", async ({ page }) => {
  for (const query of ["", "   "]) {
    await page.goto("about:blank");
    await page.goto(`/#search?q=${encodeURIComponent(query)}&scope=bey`);
    await expect(page.locator("#searchResultsSearchInput")).toHaveValue(query);
    await expect(page.locator(".search-results-summary")).toBeHidden();
    await expect(page.locator("#globalCount")).toHaveText("0");
    await expect(page.locator("#globalGrid [data-search-idle]")).toHaveText("검색어를 입력해주세요.");
    await expect(page.locator("#globalGrid .search-result-item, #globalGrid [data-search-results-page]")).toHaveCount(0);
  }

  await page.locator('[data-search-results-scope-tab="product"]').click();
  await expect(page.locator("#searchResultsSearchScope")).toHaveAttribute("data-scope", "product");
  await expect(page.locator("#globalGrid [data-search-idle]")).toHaveText("검색어를 입력해주세요.");

  await page.locator("#searchResultsSearchInput").fill("존재하지않는검색어");
  await expect(page.locator(".search-results-summary")).toBeVisible();
  await expect(page.locator("#globalCount")).toHaveText("0");
  await expect(page.locator("#globalGrid [data-search-idle]")).toHaveCount(0);
  await expect(page.locator("#globalGrid .search-empty")).toHaveText("검색결과가 없습니다.");
});

test("every public search scope survives its URL and filters actual results", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "The same route parser is shared by both layouts.");
  const cases = [
    {
      scope: "all",
      query: "BX-01",
      assertKind: async results => {
        const entries = await results.evaluateAll(items => items.map(item => item.dataset));
        expect(entries.some(entry => entry.id === "BEY-X-BX-01-DRAN-SWORD-3-60F")).toBe(true);
        expect(entries.some(entry => entry.productId === "PRODUCT-X-BX-01")).toBe(true);
      }
    },
    {
      scope: "bey",
      query: "스톰 페가시스",
      assertKind: async results => {
        const ids = await results.evaluateAll(items => items.map(item => item.dataset.id || ""));
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.every(id => id.startsWith("BEY-"))).toBe(true);
      }
    },
    {
      scope: "parts",
      query: "드랜",
      assertKind: async results => {
        const ids = await results.evaluateAll(items => items.map(item => item.dataset.id || ""));
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.every(id => id.startsWith("PART-"))).toBe(true);
      }
    },
    {
      scope: "character",
      query: "강바람",
      assertKind: async results => {
        const kinds = await results.evaluateAll(items => items.map(item => ({
          character: item.dataset.animeCharacterQuery || "",
          otherId: item.dataset.id || item.dataset.productId || item.dataset.toolsId || ""
        })));
        expect(kinds.length).toBeGreaterThan(0);
        expect(kinds.every(item => item.character && !item.otherId)).toBe(true);
      }
    },
    {
      scope: "tools",
      query: "와인더런처",
      assertKind: async results => {
        const ids = await results.evaluateAll(items => items.map(item => item.dataset.toolsId || ""));
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.every(id => id.startsWith("TOOLS-"))).toBe(true);
      }
    },
    {
      scope: "product",
      query: "BX-01",
      assertKind: async results => {
        const ids = await results.evaluateAll(items => items.map(item => item.dataset.productId || ""));
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.every(id => id.startsWith("PRODUCT-"))).toBe(true);
      }
    },
    {
      scope: "manga",
      query: "필승 가이드",
      assertKind: async results => {
        const ids = await results.evaluateAll(items => items.map(item => item.dataset.bookId || ""));
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.every(id => id.startsWith("BOOK-"))).toBe(true);
      }
    },
    {
      scope: "anime",
      query: "운명의 시작",
      assertKind: async results => {
        const ids = await results.evaluateAll(items => items.map(item => item.dataset.animeEpisodeId || ""));
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.every(Boolean)).toBe(true);
      }
    }
  ];

  for (const { scope, query, assertKind } of cases) {
    await page.goto(`/#search?q=${encodeURIComponent(query)}&scope=${scope}`);
    await expect(page).toHaveURL(new RegExp(`scope=${scope}(?:&|$)`));
    await expect(page.locator("#searchResultsSearchScope")).toHaveAttribute("data-scope", scope);
    await expect(async () => {
      await assertKind(page.locator("#globalGrid .search-result-item"));
    }).toPass({ timeout: 10_000 });
  }
});

test("real search data keeps representative result IDs and ordering", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "The same search data is shared by desktop and mobile layouts.");

  const cases = [
    {
      route: `/#search?q=${encodeURIComponent("스톰 페가시스")}&scope=bey`,
      query: "스톰 페가시스",
      scope: "bey",
      totalCount: 9,
      expectedIds: [
        "BEY-METAL-FIGHT-BB-28-STORM-PEGASIS-105RF",
        "BEY-METAL-FIGHT-BB-32-STORM-PEGASIS-105RF",
        "BEY-METAL-FIGHT-BB-44-STORM-PEGASIS-100RF",
        "BEY-BURST-B-00-STORM-PEGASIS-HR-L-DASH",
        "BEY-BURST-B-00-STORM-PEGASIS-10-G-QC-DASH",
        "BEY-BURST-B-140-02-STORM-PEGASIS-10-G-QC-DASH",
        "BEY-BURST-B-151-05-STORM-PEGASIS-HR-AT",
        "BEY-BURST-B-176-07-STORM-PEGASIS-DR-HS",
        "BEY-X-BX-00-STORM-PEGASIS-3-70RA"
      ],
      orderedGroups: [[
        "BEY-METAL-FIGHT-BB-28-STORM-PEGASIS-105RF",
        "BEY-METAL-FIGHT-BB-32-STORM-PEGASIS-105RF",
        "BEY-METAL-FIGHT-BB-44-STORM-PEGASIS-100RF",
        "BEY-X-BX-00-STORM-PEGASIS-3-70RA",
        "BEY-BURST-B-00-STORM-PEGASIS-HR-L-DASH",
        "BEY-BURST-B-00-STORM-PEGASIS-10-G-QC-DASH",
        "BEY-BURST-B-140-02-STORM-PEGASIS-10-G-QC-DASH",
        "BEY-BURST-B-151-05-STORM-PEGASIS-HR-AT",
        "BEY-BURST-B-176-07-STORM-PEGASIS-DR-HS"
      ]]
    },
    {
      route: "/#search?q=BX-01&scope=all",
      query: "BX-01",
      scope: "all",
      expectedIds: [
        "BEY-X-BX-01-DRAN-SWORD-3-60F",
        "PRODUCT-X-BX-01"
      ],
      orderedGroups: [[
        "BEY-X-BX-01-DRAN-SWORD-3-60F",
        "PRODUCT-X-BX-01"
      ]]
    },
    {
      route: `/#search?q=${encodeURIComponent("ㅅㅌㅍㄱㅅㅅ")}&scope=bey`,
      query: "ㅅㅌㅍㄱㅅㅅ",
      scope: "bey",
      totalCount: 9,
      expectedIds: [
        "BEY-METAL-FIGHT-BB-28-STORM-PEGASIS-105RF",
        "BEY-METAL-FIGHT-BB-32-STORM-PEGASIS-105RF",
        "BEY-METAL-FIGHT-BB-44-STORM-PEGASIS-100RF",
        "BEY-BURST-B-00-STORM-PEGASIS-HR-L-DASH",
        "BEY-BURST-B-00-STORM-PEGASIS-10-G-QC-DASH",
        "BEY-BURST-B-140-02-STORM-PEGASIS-10-G-QC-DASH",
        "BEY-BURST-B-151-05-STORM-PEGASIS-HR-AT",
        "BEY-BURST-B-176-07-STORM-PEGASIS-DR-HS",
        "BEY-X-BX-00-STORM-PEGASIS-3-70RA"
      ],
      orderedGroups: [[
        "BEY-METAL-FIGHT-BB-28-STORM-PEGASIS-105RF",
        "BEY-METAL-FIGHT-BB-32-STORM-PEGASIS-105RF",
        "BEY-METAL-FIGHT-BB-44-STORM-PEGASIS-100RF",
        "BEY-X-BX-00-STORM-PEGASIS-3-70RA",
        "BEY-BURST-B-00-STORM-PEGASIS-HR-L-DASH",
        "BEY-BURST-B-00-STORM-PEGASIS-10-G-QC-DASH",
        "BEY-BURST-B-140-02-STORM-PEGASIS-10-G-QC-DASH",
        "BEY-BURST-B-151-05-STORM-PEGASIS-HR-AT",
        "BEY-BURST-B-176-07-STORM-PEGASIS-DR-HS"
      ]]
    },
    {
      route: `/#search?q=${encodeURIComponent("스톰 페가시스 105RF")}&scope=product`,
      query: "스톰 페가시스 105RF",
      scope: "product",
      expectedIds: ["PRODUCT-METAL-FIGHT-BB-28", "PRODUCT-METAL-FIGHT-BB-32", "PRODUCT-METAL-FIGHT-KR-METAL-PERFECT-MASTER-SET"],
      orderedGroups: [["PRODUCT-METAL-FIGHT-BB-28", "PRODUCT-METAL-FIGHT-BB-32", "PRODUCT-METAL-FIGHT-KR-METAL-PERFECT-MASTER-SET"]]
    }
  ];

  for (const { route, query, scope, totalCount, expectedIds, orderedGroups } of cases) {
    await page.goto("about:blank");
    await page.goto(route);
    await expect(page.locator("#searchResultsSearchInput")).toHaveValue(query);
    await expect(page.locator("#searchResultsSearchScope")).toHaveAttribute("data-scope", scope);
    await expect(page.locator("#globalCount")).toHaveText(String(totalCount || expectedIds.length));
    await expect.poll(async () => (await resultIds(page)).toSorted()).toEqual(expectedIds.toSorted());
    const ids = await resultIds(page);
    for (const orderedGroup of orderedGroups) {
      expect(ids.filter(id => orderedGroup.includes(id))).toEqual(orderedGroup);
    }
  }
});

test("chassis search tags keep exact result IDs and ordering", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "The same search data is shared by desktop and mobile layouts.");

  const cases = [
    ["싱글 섀시", [
      "PART-BURST-SUPERKINGCHASSIS-1S",
      "PART-BURST-SUPERKINGCHASSIS-1D",
      "PART-BURST-SUPERKINGCHASSIS-4A"
    ]],
    ["더블 섀시", [
      "PART-BURST-SUPERKINGCHASSIS-1A",
      "PART-BURST-SUPERKINGCHASSIS-1B",
      "PART-BURST-SUPERKINGCHASSIS-2A",
      "PART-BURST-SUPERKINGCHASSIS-2B",
      "PART-BURST-SUPERKINGCHASSIS-2S",
      "PART-BURST-SUPERKINGCHASSIS-2D",
      "PART-BURST-SUPERKINGCHASSIS-3A"
    ]]
  ];

  for (const [query, expectedIds] of cases) {
    await page.goto(`/#search?q=${encodeURIComponent(query)}&scope=parts`);
    await expect(page.locator("#globalCount")).toHaveText(String(expectedIds.length));
    await expect.poll(() => resultIds(page)).toEqual(expectedIds);
  }
});

test("Judgement search uses the corrected English spelling and addresses", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "The same search data is shared by desktop and mobile layouts.");
  await page.goto(`/#search?q=${encodeURIComponent("Judgement")}&scope=all`);
  await expect.poll(() => resultIds(page)).toEqual(expect.arrayContaining([
    "PART-BURST-GACHIBASE-JUDGEMENT",
    "PART-BURST-GACHILAYER-JUDGEMENT-ASHURA-METSU",
    "BEY-BURST-B-142-JUDGEMENT-JOKER-00T-TR-ZAN",
    "BEY-BURST-B-151-08-JUDGEMENT-PEGASUS-8-DASH-G-KP-DASH-METSU"
  ]));
  expect(await resultIds(page)).toEqual(expect.not.arrayContaining([
    "PART-BURST-GACHIBASE-JUDGMENT",
    "BEY-BURST-B-142-JUDGMENT-JOKER-00T-TR-ZAN"
  ]));
});
