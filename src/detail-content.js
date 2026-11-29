import { appState } from "#app/state";
import { productItemsById } from "#app/data-store";
import { findCatalogItemById, partCategory, productCompositionItems, productLineupIds } from "#app/catalog-model";
import { detailRelationBadge, detailSectionMarkup, modalInfoSlot } from "#app/detail-view";
import { RARE_BEY_GET_BADGE, productDisplayName, productRelease, rareBeyGetEntryProductIds, rareBeyGetEntryRegion, rareBeyGetEntryStartSortValue, releaseDateSortValue, releaseHasBadge, visibleRareBeyGetEntries } from "#app/release-core";
import { partDisplayTypeLabel, typeLabels } from "#app/catalog-metadata";
import { partDetailDisplayName, partKoName } from "#app/part-name-core";

function productMetaSlot(item, region = appState.release.region) {
  if (!releaseHasBadge(item, RARE_BEY_GET_BADGE, region)) return "";
  const badge = detailRelationBadge("레어 베이 겟 목록", "rare-bey-get-list-trigger", {
    type: "button",
    "aria-label": "역대 레어 베이 겟 상품 보기",
    "data-release-region": region,
    "data-release-series": item.series || ""
  });
  return modalInfoSlot("", badge, "single-line-info-slot");
}
const productLineupTitle = product => product.lineupTitle || "등장 베이";
const productLineupComposition = (product, part) => {
  const lineupIds = productLineupIds(product);
  if (!lineupIds.length) return false;
  if (part.lineup) return true;
  return Boolean(part.target && lineupIds.includes(part.target) && /무작위|레벨별/.test(part.name || compositionItemLabel(part)));
};
const compositionItemLabel = part => {
  const target = part.target ? findCatalogItemById(part.target) : null;
  if (!target) return "";
  if (target.type === "bey") return "베이";
  if (target.type && typeLabels[target.type]) return partDisplayTypeLabel(target);
  if (target.category) return target.category;
  return "";
};

function itemDisplayName(item, region = appState.release.region, options = {}) {
  const name = region === "jp" ? item.jpName || item.name || "" : item.name || "";
  const sub = options.withSub ? item.sub || "" : "";
  return sub && !name.includes(sub) ? `${name} ${sub}` : name;
}
function itemDisplayDesc(item, region = appState.release.region) {
  return region === "jp" && item.jpDesc ? item.jpDesc : item.desc || "";
}
const compositionDisplayName = name => (name || "").replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
const compositionPartFullName = (part, label, region) => {
  if (!partKoName(part)) return "";
  const name = partDetailDisplayName(part, region);
  const type = partDisplayTypeLabel(part);
  return type && label.endsWith(` ${type}`) ? `${name} ${type}` : name;
};
const compositionBadge = (label, targetId) => detailRelationBadge(label, "product-composition-item composition-link", {
  href: `#${targetId}`,
  "data-target-id": targetId,
  "data-image-preview-id": targetId
});
function productComposition(item, region = appState.release.region) {
  const badges = productCompositionItems(item, region).map(part => {
    const name = compositionDisplayName(part.name || "");
    const quantity = part.quantity || part.qty || "1개";
    if (productLineupComposition(item, part)) return detailRelationBadge(`${name} ${quantity}`, "product-composition-item product-lineup-trigger", {
      type: "button",
      "data-product-id": item.id,
      "data-target-id": part.target || "",
      "data-image-preview-id": part.target || ""
    });
    if (!part.target) return detailRelationBadge(`${name} ${quantity}`, "product-composition-item");
    const target = findCatalogItemById(part.target);
    const targetDisplayName = region === "jp" && target ? itemDisplayName(target, region) : "";
    const displayName = compositionPartFullName(target, name, region) || targetDisplayName || name || compositionDisplayName(target?.name || "");
    return compositionBadge(`${displayName} ${quantity}`, part.target);
  }).join("");
  return detailSectionMarkup("구성", badges, { contentClass: "bey-relation-list product-composition-list" });
}
const productLineupItemName = (item, region = appState.release.region) => {
  if (productItemsById.has(item.id)) return productDisplayName(item, region);
  const combo = item.type === "bey" ? partCategory(item) : "";
  const name = partKoName(item) ? partDetailDisplayName(item, region) : itemDisplayName(item, region);
  const displayName = combo ? `${name} ${combo}` : name;
  const bundledNames = (item.bundledParts || []).map(partId => {
    const part = findCatalogItemById(partId);
    return part ? `${partDetailDisplayName(part, region)} ${partDisplayTypeLabel(part)}` : "";
  }).filter(Boolean);
  return bundledNames.length ? `${displayName} + ${bundledNames.join(" + ")}` : displayName;
};
function productLineup(item, region = appState.release.region) {
  const badges = productLineupIds(item)
    .map(id => findCatalogItemById(id))
    .filter(Boolean)
    .map(candidate => compositionBadge(productLineupItemName(candidate, region), candidate.id))
    .join("");
  return detailSectionMarkup(productLineupTitle(item), badges, { contentClass: "bey-relation-list product-composition-list" });
}

const rareBeyGetFinishGroupOrder = ["익스트림피니시", "버스트피니시", "오버피니시", "스핀피니시"];
const rareBeyGetFinishGroup = finish => {
  const value = finish || "";
  return rareBeyGetFinishGroupOrder.find(name => value.includes(name.replace("피니시", ""))) || "";
};
const rareBeyGetFinishRank = entry => {
  const rank = rareBeyGetFinishGroupOrder.indexOf(rareBeyGetFinishGroup(entry?.finish));
  return rank === -1 ? rareBeyGetFinishGroupOrder.length : rank;
};
const sortRareBeyGetCurrentEntries = entries => entries
  .map((entry, index) => ({ entry, index }))
  .sort((a, b) => rareBeyGetFinishRank(a.entry) - rareBeyGetFinishRank(b.entry) || a.index - b.index)
  .map(({ entry }) => entry);
const rareBeyGetEndSortValue = entry => releaseDateSortValue(entry?.endDate || "");
const sortRareBeyGetEndedEntries = entries => entries
  .map((entry, index) => ({ entry, index }))
  .sort((a, b) => {
    const endDiff = rareBeyGetEndSortValue(b.entry) - rareBeyGetEndSortValue(a.entry);
    const startDiff = rareBeyGetEntryStartSortValue(b.entry) - rareBeyGetEntryStartSortValue(a.entry);
    return endDiff || startDiff || a.index - b.index;
  })
  .map(({ entry }) => entry);
const rareBeyGetListDisplayName = name => String(name || "").replace(/^부스터\s+/, "");
const rareBeyGetListItemMarkup = (entry, region = appState.release.region) => {
  const productIds = rareBeyGetEntryProductIds(entry);
  const productId = entry?.productId || "";
  const primaryProduct = productItemsById.get(productId) || productItemsById.get(productIds[0]);
  if (!primaryProduct) return "";
  const entryRegion = rareBeyGetEntryRegion(entry) || region;
  const release = productRelease(primaryProduct, entryRegion);
  const name = entry.name || release.name || productDisplayName(primaryProduct, entryRegion);
  const displayName = rareBeyGetListDisplayName(name);
  const label = [displayName, entry.finish].filter(Boolean).join(" · ");
  if (!productId) return detailRelationBadge(label, "rare-bey-get-list-item");
  return detailRelationBadge(label, "rare-bey-get-list-item rare-bey-get-list-link", {
    href: `#${productId}`,
    "data-product-id": productId,
    "data-release-region": entryRegion,
    "data-image-preview-product-id": productId,
    "data-image-preview-region": entryRegion,
    "aria-label": `${label} 상세 보기`
  });
};
const rareBeyGetListSectionMarkup = (title, entries, { region = appState.release.region, current = false } = {}) => {
  if (!entries.length) return "";
  const orderedEntries = current ? sortRareBeyGetCurrentEntries(entries) : sortRareBeyGetEndedEntries(entries);
  const rows = orderedEntries.map(entry => rareBeyGetListItemMarkup(entry, region)).filter(Boolean);
  if (!rows.length) return "";
  return detailSectionMarkup(`${title} (${rows.length}개)`, rows.join(""), { className: "rare-bey-get-list-section" });
};
function rareBeyGetListMarkup({ region = appState.release.region, series = appState.release.series } = {}) {
  const entries = visibleRareBeyGetEntries({ region, series });
  const currentEntries = entries.filter(entry => entry?.isCurrent === true);
  const endedEntries = entries.filter(entry => entry?.isCurrent !== true);
  const groups = [
    rareBeyGetListSectionMarkup("현행 경품", currentEntries, { region, current: true }),
    rareBeyGetListSectionMarkup("종료 경품", endedEntries, { region })
  ].filter(Boolean);
  return groups.join("") || `<p class="rare-bey-get-empty">목록 준비 중입니다.</p>`;
}

export {
  itemDisplayDesc,
  itemDisplayName,
  productComposition,
  productLineup,
  productMetaSlot,
  rareBeyGetListMarkup
};
