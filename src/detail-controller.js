import { characterBeyDisplayName, characterBeyEntries, characterPortraitImage, characterPortraits } from "#app/character-usage";
import { partDetailDisplayName } from "#app/part-name-core";
import { animeSeasonLabels, isAnimeEpisodeHash } from "#app/anime-core";
import { appState } from "#app/state";
import { animeInfo, bookItems, bookItemsById, catalogCoreItems, catalogCoreItemsById, gameItems, gameItemsById, productItems, productItemsById, toolsItems, toolsItemsById, versionAssetUrl } from "#app/data-store";
import { cardVisualMarkup, compareToolsItemsByFirstRelease, partCategory, productLineupIds, productSerialNumber, visibleCatalogCoreItems, visibleToolsItems } from "#app/catalog-model";
import { itemDisplayDesc, itemDisplayName, productComposition, productLineup, productMetaTags, rareBeyGetListMarkup } from "#app/detail-content";
import { beyDetailSections, beyModalTags, bindModalTagPopovers, closeModalTagPopover, modalInfoSlot, modalScrollArea, modalTagGroup, modalTitle, partModalTags } from "#app/detail-view";
import { openAnimeEpisodeDetail, openCategoryReleaseDetail } from "#app/feature-loaders";
import { initializeImageLinkPreviews } from "#app/image-preview";
import { bindModalDescriptionExpanders, cancelModalViewportSync, clearModalLockStyles, closeModalSession, finishModalOpen, modal, modalBackButtonMarkup, modalController, partStats, queueModalStepDirection, queueModalTransition, routeIfNeeded, scheduleModalDescriptionMeasure, setModalContent } from "#app/modal-controller";
import { restorePageScroll } from "#app/modal-context";
import { normalizeRoute } from "#app/route-parser";
import { getModalCloseRoute, navigateToRoute } from "#app/navigation";
import { registerAppServices } from "#app/services";
import { escapeAttributeValue, escapeHtml } from "#app/markup-core";
import { productDisplayName, productDisplayRegion, productRelease, productReleasedInRegion, releaseRegionLabels, releaseSeriesLabels } from "#app/release-core";
import { scheduleScrollAffordances } from "#app/scroll-affordance";

initializeImageLinkPreviews();

const detailBackButton = (backId, backProductId, backRelease, backRegion) => {
  if (backId) {
    return modalBackButtonMarkup({ backId, backProductId, backRelease, region: backRegion, label: "베이로 돌아가기" });
  }
  return productBackButton({ backProductId, backRelease, region: backRegion });
};
const productBackButton = ({ backProductId, backRelease = false, region = "" } = {}) => {
  if (!backProductId) return "";
  return modalBackButtonMarkup({ backProductId, backRelease, region, label: "제품으로 돌아가기" });
};
const rareBeyGetListBackButton = ({ region = "", series = "", backProductId = "", backRelease = false } = {}) =>
  modalBackButtonMarkup({ backRareBeyGetList: true, backProductId, backRelease, region, series, label: "레어 베이 겟 목록으로 돌아가기" });
const productModalBackButton = (item, options = {}, region = appState.release.region) => {
  if (options.backRareBeyGetList) return rareBeyGetListBackButton({
    region: options.rareBeyGetListRegion || region,
    series: options.rareBeyGetListSeries || item?.series || appState.release.series,
    backProductId: options.rareBeyGetListBackProductId || "",
    backRelease: options.rareBeyGetListBackRelease === true
  });
  if (options.backId) return detailBackButton(options.backId, options.backProductId, options.backRelease, options.backRegion || region);
  if (options.backProductId) return productBackButton({ backProductId: options.backProductId, backRelease: options.backRelease, region });
  if (options.backRelease) return modalBackButtonMarkup({ backRelease: true, region, label: "발매목록으로 돌아가기" });
  return "";
};
const modalBackOptions = (button, fallbackRegion = "") => ({
  ...(button.dataset.backRelease ? { backRelease: true } : {}),
  ...(button.dataset.backSeries ? { series: button.dataset.backSeries } : {}),
  ...((button.dataset.backRegion || fallbackRegion) ? { region: button.dataset.backRegion || fallbackRegion } : {})
});
function bindCatalogModalBack(scope = document, { fallbackRegion = "" } = {}) {
  scope.querySelector(".modal-back")?.addEventListener("click", event => {
    event.preventDefault();
    const backButton = event.currentTarget;
    const backOptions = modalBackOptions(backButton, fallbackRegion);
    if (backButton.dataset.backRareBeyGetList) {
      queueModalTransition("back");
      openRareBeyGetListDetail({
        region: backOptions.region || appState.release.region,
        series: backOptions.series || appState.release.series,
        backProductId: backButton.dataset.backProductId || "",
        backRelease: backOptions.backRelease === true
      });
      return;
    }
    if (backButton.dataset.backId) {
      if (backButton.dataset.backProductId) backOptions.backProductId = backButton.dataset.backProductId;
      queueModalTransition("back");
      openDetail(backButton.dataset.backId, backOptions);
      return;
    }
    if (backButton.dataset.backProductId) {
      queueModalTransition("back");
      openProductEntry(backButton.dataset.backProductId, backOptions);
      return;
    }
    if (backButton.dataset.backRelease) openCategoryReleaseDetail({ region: backOptions.region || appState.release.region });
  });
}
const modalStepButtonMarkup = ({ direction, targetId, kind, label }) =>
  `<button class="ui-icon-button modal-step modal-step-${direction}" type="button" data-modal-kind="${escapeAttributeValue(kind)}" data-modal-target="${escapeAttributeValue(targetId)}" aria-label="${escapeAttributeValue(label)}"></button>`;
function modalStepButtons(list, currentId, kind) {
  const index = list.findIndex(entry => entry.id === currentId);
  if (index < 0 || list.length < 2) return "";
  const prev = list[(index - 1 + list.length) % list.length];
  const next = list[(index + 1) % list.length];
  return [
    modalStepButtonMarkup({ direction: "prev", targetId: prev.id, kind, label: "전 항목" }),
    modalStepButtonMarkup({ direction: "next", targetId: next.id, kind, label: "후 항목" })
  ].join("");
}
function bindModalStepButtons(options = {}) {
  document.querySelectorAll(".modal-step").forEach(button => button.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    const targetId = button.dataset.modalTarget;
    if (!targetId) return;
    const kind = button.dataset.modalKind || "item";
    queueModalStepDirection(button.classList.contains("modal-step-prev") ? "prev" : "next");
    openDetailByKind(kind, targetId, options[kind] || (kind === "item" ? options.item : {}) || {});
  }));
}
async function openDetailByKind(kind, targetId, options = {}) {
  if (!targetId) return;
  if (targetId.startsWith("CHARACTER-")) openCharacterDetail(targetId, options);
  else if (targetId.startsWith("MEDIA-BEY-")) openMediaBeyDetail(targetId, options);
  else if (isAnimeEpisodeHash(targetId)) await openAnimeEpisodeDetail(targetId, options);
  else if (kind === "product-lineup") openProductLineupDetail(targetId, options);
  else if (kind === "product" || targetId.startsWith("PRODUCT-")) openProductEntry(targetId, options);
  else if (kind === "tools" || targetId.startsWith("TOOLS-")) openToolsDetail(targetId, options);
  else if (kind === "book" || targetId.startsWith("BOOK-")) openBookDetail(targetId, options);
  else if (kind === "game" || targetId.startsWith("GAME-")) openGameDetail(targetId, options);
  else openDetail(targetId, options);
}
function detailName(item, region) {
  if (item.type === "bey") {
    const combo = partCategory(item);
    const name = itemDisplayName(item, region);
    return combo ? `${name} ${combo}` : name;
  }
  return partDetailDisplayName(item, region);
}
function setCatalogDetailContent({ title, kind, code = "", steps = "", back = "", tags = "", description = "", image = "", body = "" }) {
  const art = image ? `<div class="catalog-detail-visual">${cardVisualMarkup({ image, name: title })}</div>` : "";
  const info = tags || description || art ? modalInfoSlot(description, tags, description ? "" : "single-line-info-slot", art) : "";
  const bodyBlock = body ? `<div class="modal-body-block">${body}</div>` : "";
  const heading = modalTitle(title, kind === "product" ? "product-modal-name" : "");
  const root = setModalContent(`${steps}<div class="modal-inner modal-inner--content modal-inner--catalog-detail">
    ${back}
    <div class="modal-info ${kind}-modal-info">${modalScrollArea(`<div class="catalog-detail-content">${code ? `<span class="detail-number">${escapeHtml(code)}</span>` : ""}${heading}${info}${bodyBlock}</div>`)}</div></div>`);
  const detailImage = root?.querySelector(".catalog-detail-visual img");
  if (detailImage) {
    const hideUnavailableImage = () => {
      if (tags || description) detailImage.parentElement?.remove();
      else detailImage.closest(".modal-info-slot")?.remove();
      scheduleScrollAffordances(root);
    };
    if (detailImage.complete && !detailImage.naturalWidth) hideUnavailableImage();
    else detailImage.addEventListener("error", hideUnavailableImage, { once: true });
  }
  return root;
}
const validReleaseRegion = region => releaseRegionLabels[region] ? region : "";
function catalogDetailRegion(options = {}) {
  return validReleaseRegion(options.region) || "kr";
}
function openDetail(id, options = {}) {
  const detailRegion = catalogDetailRegion(options);
  const detailOptions = { ...options, region: detailRegion };
  if (routeIfNeeded({ type: "detail", id, options: detailOptions })) return;
  const item = catalogCoreItemsById.get(id);
  if (!item) return;
  closeModalTagPopover();
  const description = itemDisplayDesc(item, detailRegion);
  const isBey = item.type === "bey";
  const tags = isBey ? beyModalTags(item) : partModalTags(item);
  const visibleCoreItems = visibleCatalogCoreItems();
  const stepItems = visibleCoreItems.some(entry => entry.id === item.id) ? visibleCoreItems : catalogCoreItems;
  const modalContentRoot = setCatalogDetailContent({
    title: detailName(item, detailRegion),
    kind: isBey ? "bey" : "part",
    code: isBey ? item.productNo || item.no : "",
    steps: modalStepButtons(stepItems, item.id, "item"),
    back: detailBackButton(detailOptions.backId, detailOptions.backProductId, detailOptions.backRelease, detailRegion),
    tags,
    description,
    image: item.image,
    body: isBey ? beyDetailSections(item, detailRegion) : partStats(item)
  });
  if (!modalContentRoot) return;
  bindModalStepButtons({ item: detailOptions });
  bindCatalogModalBack(modalContentRoot);
  modalContentRoot.querySelectorAll(".user-portrait img").forEach(image => {
    const removePortrait = () => {
      image.closest(".bey-character-link")?.removeAttribute("data-image-preview-src");
      image.parentElement?.remove();
    };
    if (image.complete && !image.naturalWidth) removePortrait();
    else image.addEventListener("error", removePortrait, { once: true });
  });
  modalContentRoot.querySelectorAll(".mounted-link").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    if (!link.dataset.partId) return;
    const linkOptions = { backId: item.id, region: detailRegion };
    if (detailOptions.backProductId) linkOptions.backProductId = detailOptions.backProductId;
    if (detailOptions.backRelease) linkOptions.backRelease = true;
    queueModalTransition("composition", { sourceElement: link });
    openDetail(link.dataset.partId, linkOptions);
  }));
  modalContentRoot.querySelectorAll(".bey-product-link, .bey-character-link").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    const linkOptions = { backId: item.id, region: detailRegion, backRegion: detailRegion };
    if (detailOptions.backProductId) linkOptions.backProductId = detailOptions.backProductId;
    if (detailOptions.backRelease) linkOptions.backRelease = true;
    queueModalTransition("composition", { sourceElement: link });
    if (link.dataset.productId) openProductEntry(link.dataset.productId, { ...linkOptions, region: link.dataset.releaseRegion });
    else openCharacterDetail(link.dataset.characterId, linkOptions);
  }));
  bindModalTagPopovers(modalContentRoot);
  bindModalDescriptionExpanders(modalContentRoot);
  finishModalOpen({ contextKind: "item", contextId: item.id, contextOptions: detailOptions, root: modalContentRoot });
  scheduleModalDescriptionMeasure(modalContentRoot);
}
const portraitSeasonLabels = { "metal-fight": "1기", "metal-fight-2": "2기", "metal-fight-4d": "4D", "metal-fight-zerog": "제로G" };
const characterPortraitMarkup = character => {
  const portraits = characterPortraits(character);
  const selected = portraits.find(portrait => portrait.image === characterPortraitImage(character));
  if (!selected) return "";
  return `<section class="character-portrait-panel" aria-label="${escapeAttributeValue(`${character.name} 이미지`)}">
    <div class="character-portrait-visual"><img data-character-portrait src="${escapeAttributeValue(versionAssetUrl(selected.image))}"
      alt="${escapeAttributeValue(`${character.name} ${portraitSeasonLabels[selected.season]}`)}" width="800" height="1000" decoding="async"></div>
    ${portraits.length > 1 ? `<div class="character-portrait-seasons" role="group" aria-label="일러스트 시즌">
      ${portraits.map(portrait => `<button type="button" data-character-portrait-season="${escapeAttributeValue(portrait.season)}"
        aria-pressed="${portrait === selected}">${escapeHtml(portraitSeasonLabels[portrait.season])}</button>`).join("")}
    </div>` : ""}
  </section>`;
};

function openCharacterDetail(id, options = {}) {
  const character = animeInfo.characters.find(entry => entry.id === id);
  if (!character || routeIfNeeded({ type: "detail", id, options })) return;
  const portrait = characterPortraitMarkup(character);
  const models = characterBeyEntries(character, animeInfo).map(({ label, id: beyId }) => beyId
    ? `<a class="bey-relation-badge" href="#${escapeAttributeValue(beyId)}">${escapeHtml(label)}</a>`
    : `<span class="bey-relation-badge">${escapeHtml(label)}</span>`).join("");
  const root = setModalContent(`<div class="modal-inner modal-inner--content modal-inner--character">
    ${detailBackButton(options.backId, options.backProductId, options.backRelease, options.region)}
    <div class="modal-info part-modal-info">${modalScrollArea(`<header class="character-detail-header">${modalTitle(character.name)}
      ${character.role ? `<p class="character-detail-role">${escapeHtml(character.role)}</p>` : ""}</header>
      <div class="modal-body-block character-detail-body${portrait ? " character-detail-body--illustrated" : ""}">${portrait}
        <section class="character-usage-panel" aria-label="사용 베이"><h4 class="character-usage-heading">사용 베이</h4>
          <div class="bey-relation-list">${models}</div>
        </section>
      </div>`)}</div></div>`);
  if (!root) return;
  const portraitImage = root.querySelector("[data-character-portrait]");
  portraitImage?.addEventListener("error", () => { portraitImage.hidden = true; });
  root.querySelectorAll("[data-character-portrait-season]").forEach(button => button.addEventListener("click", () => {
    const season = button.dataset.characterPortraitSeason;
    const image = characterPortraitImage(character, season);
    if (!image || !portraitImage) return;
    portraitImage.hidden = false;
    portraitImage.src = versionAssetUrl(image);
    portraitImage.alt = `${character.name} ${portraitSeasonLabels[season]}`;
    root.querySelectorAll("[data-character-portrait-season]").forEach(entry => {
      entry.setAttribute("aria-pressed", String(entry === button));
    });
  }));
  bindCatalogModalBack(root);
  finishModalOpen({ contextKind: "character", contextId: id, contextOptions: options, root });
}
function openMediaBeyDetail(id, options) {
  const item = animeInfo.mediaBeys.find(entry => entry.id === id);
  if (!item || routeIfNeeded({ type: "detail", id, options })) return;
  const name = characterBeyDisplayName(`${item.name} ${item.combination}`);
  const season = animeSeasonLabels[item.season];
  const tags = [season, item.retailStatus === "unreleased" ? "미발매" : ""]
    .filter(Boolean).map(label => `<span>${escapeHtml(label)}</span>`).join("");
  const root = setModalContent(`<div class="modal-inner modal-inner--content modal-inner--compact">
    <div class="modal-info">${modalScrollArea(`
      ${modalTitle(name)}
      ${modalInfoSlot("", modalTagGroup(tags))}
    `)}</div></div>`);
  if (root) finishModalOpen({ contextKind: "media-bey", contextId: id, contextOptions: options, root });
}
function bindProductCompositionLinks(product, root = document, options = {}) {
  root.querySelectorAll(".product-composition-list").forEach(compositionList => compositionList.addEventListener("click", event => {
    const lineupButton = event.target.closest(".product-lineup-trigger");
    if (lineupButton && compositionList.contains(lineupButton)) {
      event.preventDefault();
      if (!lineupButton.dataset.productId) return;
      queueModalTransition("composition", { sourceElement: lineupButton });
      openProductLineupDetail(lineupButton.dataset.productId, { ...options, skipRoute: true });
      return;
    }
    const link = event.target.closest(".composition-link");
    if (!link || !compositionList.contains(link)) return;
    event.preventDefault();
    const targetId = link.dataset.targetId;
    if (!targetId) return;
    const backOptions = { backProductId: product.id };
    if (options.backRelease) backOptions.backRelease = true;
    if (options.region) backOptions.region = options.region;
    queueModalTransition("composition", { sourceElement: link });
    openDetailByKind("", targetId, backOptions);
  }));
}
function bindRareBeyGetListLinks(root = document, options = {}) {
  root.querySelectorAll(".rare-bey-get-list-link").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    const productId = link.dataset.productId;
    if (!productId) return;
    const region = releaseRegionLabels[link.dataset.releaseRegion] ? link.dataset.releaseRegion : options.region;
    queueModalTransition("composition", { sourceElement: link });
    openProductEntry(productId, {
      ...options,
      region,
      backRareBeyGetList: true,
      rareBeyGetListRegion: region,
      rareBeyGetListSeries: options.series || appState.release.series,
      rareBeyGetListBackProductId: options.backProductId || "",
      rareBeyGetListBackRelease: options.backRelease === true
    });
  }));
}
function openRareBeyGetListDetail(options = {}) {
  const { skipRoute = false, ...detailOptions } = options;
  const normalizedRoute = normalizeRoute({ type: "rare-bey-get-list", options: detailOptions });
  const routeOptions = normalizedRoute.options || {};
  const region = routeOptions.region || appState.release.region;
  const series = routeOptions.series || appState.release.series;
  const backProductId = routeOptions.backProductId || "";
  const backRelease = routeOptions.backRelease === true;
  if (!skipRoute && routeIfNeeded(normalizedRoute)) return;
  const modalContentRoot = setCatalogDetailContent({
    title: "레어 베이 겟 목록",
    kind: "product",
    back: productBackButton({ backProductId, backRelease, region }),
    body: rareBeyGetListMarkup({ region, series })
  });
  if (!modalContentRoot) return;
  bindCatalogModalBack(modalContentRoot, { fallbackRegion: region });
  bindRareBeyGetListLinks(modalContentRoot, { region, series, backProductId, backRelease });
  finishModalOpen({ contextKind: "rare-bey-get-list", contextId: "rare-bey-get-list", contextOptions: { region, series, backProductId, backRelease }, root: modalContentRoot });
}
function openProductLineupDetail(id, options = {}) {
  const item = productItemsById.get(id);
  if (!item) return;
  const { skipRoute = false, ...detailOptions } = options;
  if (!skipRoute && routeIfNeeded({ type: "detail", id, options: detailOptions })) return;
  const requestedRegion = releaseRegionLabels[detailOptions.region] ? detailOptions.region : (releaseRegionLabels[appState.release.region] ? appState.release.region : "kr");
  const region = productDisplayRegion(item, requestedRegion);
  // A nested product locale must not change the release list behind the modal.
  if (appState.modal.originRoute?.type !== "category-release") appState.release.region = region;
  const modalContentRoot = setProductModalContent(item, region, detailOptions, { body: productLineup(item, region) });
  if (!modalContentRoot) return;
  bindCatalogModalBack(modalContentRoot, { fallbackRegion: region });
  bindProductCompositionLinks(item, modalContentRoot, { ...detailOptions, region });
  finishModalOpen({ contextKind: "product-lineup", contextId: item.id, contextOptions: { ...detailOptions, region }, root: modalContentRoot });
}
function setProductModalContent(item, region, options, { steps, tags, body }) {
  return setCatalogDetailContent({
    title: productDisplayName(item, region),
    kind: "product",
    steps,
    back: productModalBackButton(item, options, region),
    tags,
    image: productRelease(item, region).image || item.image,
    body
  });
}
function openProductEntry(id, options = {}) {
  const item = productItemsById.get(id);
  if (!item) return;
  if (item.lineupEntryMode === "lineup-first" && productLineupIds(item).length) {
    openProductLineupDetail(id, options);
    return;
  }
  openProductDetail(id, options);
}
function openProductDetail(id, options = {}) {
  const item = productItemsById.get(id);
  if (!item) return;
  if (routeIfNeeded({ type: "detail", id, options })) return;
  const requestedRegion = releaseRegionLabels[options.region] ? options.region : (releaseRegionLabels[appState.release.region] ? appState.release.region : "kr");
  const region = productDisplayRegion(item, requestedRegion);
  const stepRegion = requestedRegion === "kr" ? "kr" : region;
  // A nested product locale must not change the release list behind the modal.
  if (appState.modal.originRoute?.type !== "category-release") appState.release.region = region;
  const productStepSource = productItems.filter(entry => !entry.lineupOnly).sort((a, b) => productSerialNumber(a, stepRegion) - productSerialNumber(b, stepRegion));
  const stepItems = productStepSource.filter(entry => productReleasedInRegion(entry, stepRegion));
  const modalContentRoot = setProductModalContent(item, region, options, {
    steps: modalStepButtons(stepItems, item.id, "product"),
    tags: productMetaTags(item, region),
    body: productComposition(item, region)
  });
  if (!modalContentRoot) return;
  bindModalStepButtons({ product: { ...options, region: stepRegion } });
  bindCatalogModalBack(modalContentRoot, { fallbackRegion: region });
  bindProductCompositionLinks(item, modalContentRoot, { ...options, region });
  modalContentRoot.querySelector(".rare-bey-get-list-trigger")?.addEventListener("click", event => {
    event.preventDefault();
    const trigger = event.currentTarget;
    const triggerRegion = releaseRegionLabels[trigger.dataset.releaseRegion] ? trigger.dataset.releaseRegion : region;
    const triggerSeries = releaseSeriesLabels[trigger.dataset.releaseSeries] ? trigger.dataset.releaseSeries : item.series;
    queueModalTransition("composition", { sourceElement: trigger });
    openRareBeyGetListDetail({
      region: triggerRegion,
      series: triggerSeries,
      backProductId: item.id,
      backRelease: options.backRelease === true
    });
  });
  finishModalOpen({ contextKind: "product", contextId: item.id, contextOptions: { ...options, region }, root: modalContentRoot });
}
function openSimpleCatalogDetail({ item, options = {}, kind, stepItems, tags = "" }) {
  if (routeIfNeeded({ type: "detail", id: item.id, options })) return;
  const backButton = productBackButton({ backProductId: options.backProductId, backRelease: options.backRelease, region: options.region });
  const title = itemDisplayName(item, options.region);
  const description = itemDisplayDesc(item, options.region);
  const steps = modalStepButtons(stepItems, item.id, kind);
  const modalContentRoot = item.image ? setCatalogDetailContent({
    title,
    kind,
    steps,
    back: backButton,
    tags,
    description,
    image: item.image
  }) : setModalContent(`${steps}<div class="modal-inner modal-inner--content modal-inner--compact">
    ${backButton}
    <div class="modal-info part-modal-info">${modalScrollArea(`${modalTitle(title)}
    ${modalInfoSlot(description, tags)}`)}</div></div>`);
  if (!modalContentRoot) return;
  bindModalStepButtons({ [kind]: options });
  bindCatalogModalBack(modalContentRoot);
  finishModalOpen({ contextKind: kind, contextId: item.id, contextOptions: options, root: modalContentRoot });
}
const compareItemsByKoreanName = (a, b) => a.name.localeCompare(b.name, "ko");
const simpleCatalogDetailConfigs = {
  tools: {
    itemsById: toolsItemsById,
    stepItems: item => {
      const visibleItems = visibleToolsItems();
      return visibleItems.some(entry => entry.id === item.id) ? visibleItems : toolsItems.slice().sort(compareToolsItemsByFirstRelease);
    }
  },
  book: {
    itemsById: bookItemsById,
    stepItems: () => bookItems.slice().sort(compareItemsByKoreanName),
    tags: item => modalTagGroup(`<span>${item.category || "도서"}</span>`)
  },
  game: {
    itemsById: gameItemsById,
    stepItems: () => gameItems.slice().sort(compareItemsByKoreanName)
  }
};
function openConfiguredSimpleCatalogDetail(kind, id, options = {}) {
  const config = simpleCatalogDetailConfigs[kind];
  const item = config?.itemsById.get(id);
  if (!item) return;
  openSimpleCatalogDetail({
    item,
    options,
    kind,
    stepItems: config.stepItems(item),
    tags: config.tags?.(item) || ""
  });
}
function openToolsDetail(id, options = {}) {
  openConfiguredSimpleCatalogDetail("tools", id, options);
}
function openBookDetail(id, options = {}) {
  openConfiguredSimpleCatalogDetail("book", id, options);
}
function openGameDetail(id, options = {}) {
  openConfiguredSimpleCatalogDetail("game", id, options);
}
function closeDetail() {
  const targetRoute = getModalCloseRoute();
  const targetScrollY = modalController.capturePageScroll();
  closeModalSession();
  navigateToRoute(targetRoute, { replace: true, preserveScroll: true, preserveSearch: true });
  restorePageScroll(targetScrollY);
}
document.querySelector("#modalClose").addEventListener("click", closeDetail);
document.querySelector("[data-modal-overlay]")?.addEventListener("click", () => {
  if (!modalController.isSheet) closeDetail();
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || event.defaultPrevented || !modal.open || !(modalController.isSheet || modalController.isPanel)) return;
  event.preventDefault();
  if (appState.modal.activeTagButton) closeModalTagPopover();
  else closeDetail();
});
modal.addEventListener("cancel", event => {
  event.preventDefault();
  if (appState.modal.activeTagButton) {
    closeModalTagPopover();
    return;
  }
  closeDetail();
});
modal.addEventListener("close", () => {
  if (modal.open) return;
  cancelModalViewportSync();
  clearModalLockStyles();
});

registerAppServices({
  finishModalOpen,
  itemDisplayName,
  modal,
  modalBackButtonMarkup,
  openBookDetail,
  openDetail,
  openGameDetail,
  openProductEntry,
  openToolsDetail,
  queueModalTransition,
  routeIfNeeded,
  setModalContent
});


export {
  itemDisplayName,
  openBookDetail,
  openDetail,
  openDetailByKind,
  openGameDetail,
  openProductEntry,
  openRareBeyGetListDetail,
  openToolsDetail
};
