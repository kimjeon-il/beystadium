import { isCodedPartName, partKoName } from "#app/part-name-core";
import { resolveProductComposition } from "#app/product-relations-core";
import { appState } from "#app/state";
import {
  bookItemsById,
  catalogCoreItemOrder,
  catalogCoreItems,
  catalogCoreItemsById,
  gameItemsById,
  partItems,
  productItems,
  productItemsById,
  toolsItemOrder,
  toolsItems,
  toolsItemsById,
  versionAssetUrl
} from "#app/data-store";
import {
  productRelease,
  productReleasedInRegion,
  productSerialNumber,
  releaseDateSortValue,
  releaseRegionLabels,
  releaseSeriesOrder
} from "#app/release-core";
import { escapeAttributeValue, escapeHtml } from "#app/markup-core";
import {
  catalogItemSearchFields,
  catalogSearchQuery,
  createSearchRecord,
  matchSearchRecord,
  prepareCatalogSearchQuery,
  toolsSearchFields
} from "#app/search-engine";
import { partDisplayTypeLabel } from "#app/catalog-metadata";
import { burstSystems, catalogBattleTypeForTerm } from "./catalog-filter-core.js?v=20261129-burst-filters";

const catalogSourceOrder = item => {
  if (!item || typeof item !== "object") return Number.MAX_SAFE_INTEGER;
  const toolsOrder = toolsItemOrder.get(item);
  if (toolsOrder !== undefined) return 100000 + toolsOrder;
  const coreOrder = catalogCoreItemOrder.get(item);
  return coreOrder !== undefined ? coreOrder : Number.MAX_SAFE_INTEGER;
};
const zeroGBottomId = "PART-METAL-FIGHT-BOTTOM-CIRCLE-FLAT";
let zeroGBottomIndex = null;
const zeroGBottomStartIndex = () => {
  if (zeroGBottomIndex === null) zeroGBottomIndex = partItems.findIndex(item => item.id === zeroGBottomId);
  return zeroGBottomIndex;
};
const findCatalogItemById = id => catalogCoreItemsById.get(id) || toolsItemsById.get(id) || bookItemsById.get(id) || gameItemsById.get(id) || productItemsById.get(id) || null;

const cardVisualMarkup = item => item.image
  ? `<img class="bey-image" src="${escapeAttributeValue(versionAssetUrl(item.image))}" alt="${escapeAttributeValue(item.name || "")}" width="240" height="240" sizes="(max-width: 639px) calc((100vw - 44px) / 2), (max-width: 1023px) 28vw, 220px" loading="lazy" decoding="async">`
  : "";
const catalogCardVisualMarkup = item => item.image
  ? `<div class="catalog-card-visual">${cardVisualMarkup(item)}</div>`
  : "";
const partCategory = item => item.sub || "";
const catalogCardTypeLabel = item => partDisplayTypeLabel(item);
const beyCardCode = item => item.type === "bey" ? item.productNo || item.no || "" : "";
const catalogCardActionMarkup = item => {
  const name = [item.name || "항목", item.type === "bey" ? item.sub : "", beyCardCode(item)].filter(Boolean).join(" ");
  return `<button class="ui-card-button catalog-card-action" type="button" aria-label="${escapeAttributeValue(`${name} 상세 보기`)}"></button>`;
};
const catalogCardTitle = (label, title, className = "", identifiers = "") => {
  const titleClass = ["card-name", className].filter(Boolean).join(" ");
  return `
    <h3 class="${titleClass}">
      <span class="catalog-card-title">${title}</span>
      ${label === "베이" ? identifiers : `<span class="catalog-card-badge">${label}</span>`}
    </h3>`;
};
const beyCardNameParts = item => {
  const name = item.name || "";
  if (item.series === "burst" && name.includes(".")) {
    const split = name.indexOf(".");
    return [name.slice(0, split), name.slice(split + 1)];
  }
  if (item.series === "x") {
    let split = name.search(/\s+(?=(?:[A-Z0-9]+-\d{2})?[A-Z][A-Za-z\d]{0,3}(?:\s|$))/);
    if (split > 0) {
      if (item.parts?.some(id => id.startsWith("PART-X-BLADE-ASSIST-BLADE-"))) {
        const assist = /[가-힣]([A-Z]+)$/.exec(name.slice(0, split));
        if (assist) split -= assist[1].length;
      }
      return [name.slice(0, split), name.slice(split).trimStart()];
    }
  }
  return [name, item.sub || ""];
};
const namedPartTypes = new Set(["face", "stoneface", "wheel", "clearwheel", "4dclearwheel", "lightwheel", "metalwheel", "4dmetalwheel", "chromewheel", "crystalwheel"]);
const cardInfo = item => {
  if (isCodedPartName(item)) {
    const fullEn = item.type === "track" && /^\d+$/.test(item.name) ? "&nbsp;" : item.en;
    return `${catalogCardTitle(catalogCardTypeLabel(item), item.name, "code-name")}<p class="card-full-en">${fullEn}</p><p class="card-full-ko">${partKoName(item) || "&nbsp;"}</p>`;
  }
  if (item.type === "bey") {
    const [name, combination] = beyCardNameParts(item);
    const code = beyCardCode(item);
    const identifiers = combination || code ? `<span class="catalog-card-identifiers">
      ${combination ? `<span class="catalog-card-combination">${escapeHtml(combination)}</span>` : ""}
      ${code ? `<span class="catalog-card-code">${escapeHtml(code)}</span>` : ""}
    </span>` : "";
    return catalogCardTitle(catalogCardTypeLabel(item), escapeHtml(name), "", identifiers);
  }
  if (namedPartTypes.has(item.type)) {
    return `${catalogCardTitle(catalogCardTypeLabel(item), item.name)}<p class="card-full-en">${item.en}</p><p class="card-full-ko">&nbsp;</p>`;
  }
  return `${catalogCardTitle(catalogCardTypeLabel(item), item.name)}<p class="card-en">${item.en}</p>`;
};

const catalogSearchRecordCache = new WeakMap();
const catalogListSearchRecord = item => {
  if (!item || typeof item !== "object") return createSearchRecord("catalog-item", item, [], 0);
  const cached = catalogSearchRecordCache.get(item);
  if (cached) return cached;
  const isToolsItem = toolsItemsById.has(item.id);
  const order = catalogSourceOrder(item);
  const record = createSearchRecord(isToolsItem ? "tools" : "catalog-item", item, isToolsItem ? toolsSearchFields(item, { includeSeries: false }) : catalogItemSearchFields(item, { includeSeries: false }), order);
  catalogSearchRecordCache.set(item, record);
  return record;
};
const catalogListSearchScore = (item, query) => matchSearchRecord(catalogListSearchRecord(item), query).score;

const toolsCard = item => `
  <article class="category-card catalog-card product-card" data-tools-id="${item.id}">
    ${catalogCardActionMarkup(item)}
    ${catalogCardVisualMarkup(item)}
    ${catalogCardTitle(item.category, item.name)}
    <p class="card-full-en">${item.en}</p>
    <p class="card-full-ko">&nbsp;</p>
  </article>`;
function productCompositionItems(item, region = appState.release.region) {
  return resolveProductComposition(item, region, productRelease(item, region));
}
const productLineupIds = product => Array.isArray(product?.lineupPool) ? product.lineupPool : [];
const compareCatalogFirstReleaseMeta = (a, b) =>
  a.dateSort - b.dateSort ||
  a.productIndex - b.productIndex ||
  a.compositionIndex - b.compositionIndex ||
  a.regionIndex - b.regionIndex;
const releaseRegions = Object.keys(releaseRegionLabels);
let firstReleaseMetaMapsCache = null;
let catalogProductNumberKeyCache = new WeakMap();
const rememberReleaseMeta = (map, target, meta) => {
  const prev = map.get(target);
  if (!prev || compareCatalogFirstReleaseMeta(meta, prev) < 0) map.set(target, meta);
};
const firstReleaseMetaMaps = () => {
  if (firstReleaseMetaMapsCache) return firstReleaseMetaMapsCache;
  const catalogCore = new Map();
  const tools = new Map();
  const rememberTarget = (target, meta) => {
    if (target?.startsWith("TOOLS-") && toolsItemsById.has(target)) rememberReleaseMeta(tools, target, meta);
    if (catalogCoreItemsById.has(target)) rememberReleaseMeta(catalogCore, target, meta);
  };
  productItems.forEach((product, productIndex) => {
    releaseRegions.forEach((region, regionIndex) => {
      if (!productReleasedInRegion(product, region)) return;
      const release = productRelease(product, region);
      const dateSort = releaseDateSortValue(release.releaseDate || release.release);
      if (dateSort === Number.MAX_SAFE_INTEGER) return;
      productCompositionItems(product, region).forEach((part, compositionIndex) => {
        rememberTarget(part.target, { dateSort, productIndex, compositionIndex, regionIndex });
      });
      productLineupIds(product).forEach((target, lineupIndex) => {
        if (!catalogCoreItemsById.has(target)) return;
        rememberReleaseMeta(catalogCore, target, { dateSort, productIndex, compositionIndex: 1000 + lineupIndex, regionIndex });
      });
    });
  });
  firstReleaseMetaMapsCache = { catalogCore, tools };
  return firstReleaseMetaMapsCache;
};
const toolsFirstReleaseMetaMap = () => firstReleaseMetaMaps().tools;
const compareToolsItemsByFirstRelease = (a, b) => {
  const metaA = toolsFirstReleaseMetaMap().get(a.id);
  const metaB = toolsFirstReleaseMetaMap().get(b.id);
  if (metaA && metaB) {
    const metaDiff = compareCatalogFirstReleaseMeta(metaA, metaB);
    if (metaDiff) return metaDiff;
  } else if (metaA || metaB) {
    return metaA ? -1 : 1;
  }
  return a.name.localeCompare(b.name, "ko");
};
const catalogCoreFirstReleaseMetaMap = () => firstReleaseMetaMaps().catalogCore;
const catalogFirstReleaseMeta = item => {
  if (!item?.id) return null;
  const meta = toolsItemsById.has(item.id)
    ? toolsFirstReleaseMetaMap().get(item.id)
    : catalogCoreFirstReleaseMetaMap().get(item.id);
  return meta?.dateSort === Number.MAX_SAFE_INTEGER ? null : meta || null;
};
const compareCatalogItemsByLatestRelease = (a, b) => {
  const metaA = catalogFirstReleaseMeta(a);
  const metaB = catalogFirstReleaseMeta(b);
  if (metaA && metaB) {
    const dateDiff = metaB.dateSort - metaA.dateSort;
    if (dateDiff) return dateDiff;
    return 0;
  }
  if (metaA || metaB) return metaA ? -1 : 1;
  return 0;
};
const catalogProductPrefixRank = {
  B: 1,
  BB: 1,
  BBG: 2,
  BX: 1,
  UX: 2,
  CX: 3
};
const catalogLatestSeriesOrder = [...releaseSeriesOrder()].reverse();
const catalogLatestSeriesRanks = new Map(catalogLatestSeriesOrder.map((series, index) => [series, index]));
const catalogLatestSeriesRank = item => {
  const index = catalogLatestSeriesRanks.get(item?.series);
  return index ?? catalogLatestSeriesOrder.length;
};
const catalogToolFirstReleaseProductNo = item => {
  const meta = toolsFirstReleaseMetaMap().get(item?.id);
  const product = Number.isInteger(meta?.productIndex) ? productItems[meta.productIndex] : null;
  if (!product) return "";
  const region = releaseRegions[meta.regionIndex] || appState.release.region;
  const release = productRelease(product, region);
  return release.no || product.no || "";
};
const catalogProductNumberKey = item => {
  if (!item || typeof item !== "object") return null;
  if (catalogProductNumberKeyCache.has(item)) return catalogProductNumberKeyCache.get(item);
  const source = [
    item?.productNo,
    item?.no,
    toolsItemsById.has(item?.id) ? catalogToolFirstReleaseProductNo(item) : "",
    item?.id
  ].filter(Boolean).join(" ");
  const match = source.match(/\b(BBG|BX|UX|CX|BB|B)[-_\s]?(\d+)/i);
  if (!match) {
    catalogProductNumberKeyCache.set(item, null);
    return null;
  }
  const prefix = match[1].toUpperCase();
  const key = {
    prefixRank: catalogProductPrefixRank[prefix] || 0,
    number: Number(match[2]) || 0
  };
  catalogProductNumberKeyCache.set(item, key);
  return key;
};
const compareCatalogProductNumberKeys = (a, b) => {
  if (a && b) {
    const prefixDiff = b.prefixRank - a.prefixRank;
    if (prefixDiff) return prefixDiff;
    return b.number - a.number;
  }
  if (a || b) return a ? -1 : 1;
  return 0;
};
const compareCatalogProductNumberKeysAsc = (a, b) => {
  if (a && b) {
    const prefixDiff = a.prefixRank - b.prefixRank;
    if (prefixDiff) return prefixDiff;
    return a.number - b.number;
  }
  if (a || b) return a ? -1 : 1;
  return 0;
};
const compareCatalogItemsByOldestRelease = (a, b) => {
  const metaA = catalogFirstReleaseMeta(a);
  const metaB = catalogFirstReleaseMeta(b);
  if (metaA && metaB) {
    const dateDiff = metaA.dateSort - metaB.dateSort;
    if (dateDiff) return dateDiff;
    return 0;
  }
  if (metaA || metaB) return metaA ? -1 : 1;
  return 0;
};
const compareCatalogItemsByLatest = (a, b) => {
  const seriesDiff = catalogLatestSeriesRank(a) - catalogLatestSeriesRank(b);
  if (seriesDiff) return seriesDiff;
  const releaseDiff = compareCatalogItemsByLatestRelease(a, b);
  if (releaseDiff) return releaseDiff;
  const numberDiff = compareCatalogProductNumberKeys(catalogProductNumberKey(a), catalogProductNumberKey(b));
  if (numberDiff) return numberDiff;
  const orderDiff = catalogSourceOrder(b) - catalogSourceOrder(a);
  if (orderDiff) return orderDiff;
  return (a?.name || "").localeCompare(b?.name || "", "ko", { numeric: true });
};
const compareCatalogItemsByOldest = (a, b) => {
  const seriesDiff = catalogLatestSeriesRank(b) - catalogLatestSeriesRank(a);
  if (seriesDiff) return seriesDiff;
  const releaseDiff = compareCatalogItemsByOldestRelease(a, b);
  if (releaseDiff) return releaseDiff;
  const numberDiff = compareCatalogProductNumberKeysAsc(catalogProductNumberKey(a), catalogProductNumberKey(b));
  if (numberDiff) return numberDiff;
  const orderDiff = catalogSourceOrder(a) - catalogSourceOrder(b);
  if (orderDiff) return orderDiff;
  return (a?.name || "").localeCompare(b?.name || "", "ko", { numeric: true });
};
const compareCatalogItemsByNumberAsc = (a, b) => {
  const numberDiff = compareCatalogProductNumberKeysAsc(catalogProductNumberKey(a), catalogProductNumberKey(b));
  if (numberDiff) return numberDiff;
  return compareCatalogItemsByLatest(a, b);
};
const compareCatalogItemsByNumberDesc = (a, b) => {
  const numberDiff = compareCatalogProductNumberKeys(catalogProductNumberKey(a), catalogProductNumberKey(b));
  if (numberDiff) return numberDiff;
  return compareCatalogItemsByLatest(a, b);
};
const catalogSortOptions = [
  { value: "no-asc", label: "번호순 ↑", compare: compareCatalogItemsByNumberAsc },
  { value: "no-desc", label: "번호순 ↓", compare: compareCatalogItemsByNumberDesc },
  { value: "latest", label: "최신순", compare: compareCatalogItemsByLatest },
  { value: "oldest", label: "오래된순", compare: compareCatalogItemsByOldest }
];
const activeCatalogSortOption = () => catalogSortOptions.find(option => option.value === appState.catalog.sort) || catalogSortOptions[2];
const catalogItemMatchesSeries = item => appState.catalog.series === "all" || item?.series === appState.catalog.series;
const catalogXLine = item => {
  if (item.series !== "x") return "";
  if (item.xLine || item.type !== "bey") return item.xLine || "";
  for (const id of item.parts || []) {
    const part = catalogCoreItemsById.get(id);
    if (part?.type === "blade" && part.xLine) return part.xLine;
  }
  return "";
};
const catalogItemMatchesSystem = (item, system) => {
  if (item.series === "metal fight") return item.structure === system;
  if (item.series !== "burst") return false;
  const types = burstSystems[system]?.partTypes;
  if (!types) return false;
  return item.type === "bey"
    ? item.parts?.some(id => types.includes(catalogCoreItemsById.get(id)?.type))
    : types.includes(item.type);
};
const catalogItemMatchesFacets = item => {
  const { system, line, type, spin } = appState.catalog.filters;
  return (!system || catalogItemMatchesSystem(item, system)) &&
    (!line || catalogXLine(item) === line) &&
    (!type || item.battleType === type) && (!spin || item.spin === spin);
};
const catalogUsesDefaultBrowseSet = query => !appState.catalog.kind && query.isEmpty && !Object.keys(appState.catalog.filters).length;
const CATALOG_VISIBLE_ITEMS_CACHE_LIMIT = 48;
const catalogVisibleItemsCache = new Map();
const invalidateCatalogDerivedCaches = () => {
  zeroGBottomIndex = null;
  firstReleaseMetaMapsCache = null;
  catalogProductNumberKeyCache = new WeakMap();
  catalogVisibleItemsCache.clear();
};
const prepareCatalogSortMetadata = () => {
  firstReleaseMetaMaps();
  catalogCoreItems.forEach(catalogProductNumberKey);
  toolsItems.forEach(catalogProductNumberKey);
};
window.addEventListener("beystadium:data-loaded", event => {
  if (event.detail?.kind === "series") invalidateCatalogDerivedCaches();
});
const cacheCatalogVisibleItems = (key, factory) => {
  const cached = catalogVisibleItemsCache.get(key);
  if (cached) return cached;
  if (catalogVisibleItemsCache.size >= CATALOG_VISIBLE_ITEMS_CACHE_LIMIT) {
    catalogVisibleItemsCache.delete(catalogVisibleItemsCache.keys().next().value);
  }
  const items = factory();
  catalogVisibleItemsCache.set(key, items);
  return items;
};
const catalogVisibleCacheKey = bucket => `${bucket}|${catalogRenderKey()}`;
const sortCatalogItems = items => items.sort(activeCatalogSortOption().compare);
const visibleCatalogSubsetItems = ({ bucket, items, includeItem }) =>
  cacheCatalogVisibleItems(catalogVisibleCacheKey(bucket), () => {
    const query = prepareCatalogSearchQuery(catalogSearchQuery());
    const battleTypes = [];
    const textTerms = query.terms.filter(term => {
      const type = catalogBattleTypeForTerm(term.raw);
      if (type) battleTypes.push(type);
      return !type;
    });
    const textQuery = battleTypes.length ? prepareCatalogSearchQuery(textTerms.map(term => term.raw).join(" ")) : query;
    return sortCatalogItems(items.filter(item =>
      includeItem(item, query) && catalogItemMatchesFacets(item) &&
      battleTypes.every(type => item.battleType === type) &&
      (textQuery.isEmpty || catalogListSearchScore(item, textQuery) > 0)
    ));
  });
const visibleToolsItems = () => visibleCatalogSubsetItems({
  bucket: "tools",
  items: toolsItems,
  includeItem: (item, query) => catalogItemMatchesSeries(item) && (
    appState.catalog.kind === "tools" ||
    (!appState.catalog.kind && !query.isEmpty)
  )
});
const visibleCatalogCoreItems = () => visibleCatalogSubsetItems({
  bucket: "core",
  items: catalogCoreItems,
  includeItem: (item, query) => {
    if (appState.catalog.kind === "tools" || !catalogItemMatchesSeries(item)) return false;
    const useDefaultBrowseSet = catalogUsesDefaultBrowseSet(query);
    const effectiveCatalogItemType = useDefaultBrowseSet ? "bey" : appState.catalog.kind || "all";
    if (effectiveCatalogItemType === "bey" && item.type !== "bey") return false;
    if (effectiveCatalogItemType === "parts" && item.type === "bey") return false;
    return true;
  }
});
const visibleCatalogItems = () => {
  const cacheKey = catalogVisibleCacheKey("all");
  return cacheCatalogVisibleItems(cacheKey, () =>
    sortCatalogItems([...visibleCatalogCoreItems(), ...visibleToolsItems()])
  );
};

const catalogRenderKey = () => [
  appState.catalog.kind || "",
  appState.catalog.series || "all",
  appState.catalog.sort,
  JSON.stringify(appState.catalog.filters),
  catalogSearchQuery()
].join("|");

export {
  activeCatalogSortOption,
  cardInfo,
  catalogCardActionMarkup,
  cardVisualMarkup,
  catalogCardVisualMarkup,
  catalogRenderKey,
  catalogSortOptions,
  catalogVisibleItemsCache,
  compareToolsItemsByFirstRelease,
  findCatalogItemById,
  isCodedPartName,
  partCategory,
  partKoName,
  prepareCatalogSortMetadata,
  productCompositionItems,
  productLineupIds,
  productSerialNumber,
  toolsCard,
  visibleCatalogCoreItems,
  visibleCatalogItems,
  visibleToolsItems,
  zeroGBottomStartIndex
};
