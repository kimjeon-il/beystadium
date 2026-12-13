import { BeystadiumDataStore, bookItemsById, catalogCoreItemsById, gameItemsById, productItemsById, toolsItemsById, versionAssetUrl } from "#app/data-store";
import { releaseRegionLabels } from "#app/release-core";
import { clamp, visualViewportRect } from "#app/floating-layer";

const previewSelector = "[data-image-preview-src], [data-image-preview-id], [data-image-preview-product-id]";
const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)");
const failedSources = new Set();
const previewGap = 12;
const viewportInset = 12;
const hoverDelay = 120;

let initialized = false;
let previewElement = null;
let previewImage = null;
let activeAnchor = null;
let activeSource = "";
let openTimer = 0;
let requestToken = 0;
let positionFrame = 0;
let lastInputMethod = "keyboard";
let activePreviewMode = "";
let touchCloseWatcher = null;

const previewAnchorFrom = target => target?.closest?.(previewSelector) || null;
const previewItemById = id => catalogCoreItemsById.get(id)
  || toolsItemsById.get(id)
  || bookItemsById.get(id)
  || gameItemsById.get(id)
  || null;
const previewSourceForAnchor = anchor => {
  const explicitSource = anchor?.dataset.imagePreviewSrc;
  if (explicitSource) return versionAssetUrl(explicitSource);
  const productId = anchor?.dataset.imagePreviewProductId;
  if (productId) {
    const region = anchor.dataset.imagePreviewRegion;
    if (!releaseRegionLabels[region]) return "";
    return versionAssetUrl(productItemsById.get(productId)?.releases?.[region]?.image || "");
  }
  const itemId = anchor?.dataset.imagePreviewId;
  return itemId ? versionAssetUrl(previewItemById(itemId)?.image || "") : "";
};
const previewHostForAnchor = anchor =>
  anchor?.closest?.("dialog[open]")?.querySelector(".modal-stage") || document.body;

function ensurePreviewElement(anchor) {
  if (!previewElement) {
    previewElement = document.createElement("div");
    previewElement.className = "link-image-preview";
    previewElement.hidden = true;
    previewElement.setAttribute("aria-hidden", "true");
    previewImage = document.createElement("img");
    previewImage.alt = "";
    previewImage.width = 240;
    previewImage.height = 240;
    previewImage.decoding = "async";
    previewElement.append(previewImage);
  }
  const host = previewHostForAnchor(anchor);
  if (previewElement.parentElement !== host) host.append(previewElement);
  return previewElement;
}

function positionLinkImagePreview() {
  positionFrame = 0;
  if (!activeAnchor?.isConnected || !previewElement || previewElement.hidden) {
    hideLinkImagePreview();
    return;
  }
  const positionAnchor = activeAnchor.querySelector("[data-image-preview-position]") || activeAnchor;
  const anchorRect = positionAnchor.getBoundingClientRect();
  const viewport = visualViewportRect();
  if (anchorRect.bottom <= viewport.top || anchorRect.top >= viewport.bottom
    || anchorRect.right <= viewport.left || anchorRect.left >= viewport.right) {
    hideLinkImagePreview();
    return;
  }
  const previewRect = previewElement.getBoundingClientRect();
  // Keep a transparent portrait preview clear of neighboring users.
  const users = activeAnchor.closest(".bey-users .bey-relation-list");
  const right = users ? Math.max(...Array.from(users.children, link => link.getBoundingClientRect().right)) : anchorRect.right;
  const availableRight = viewport.right - right - previewGap;
  const availableLeft = anchorRect.left - viewport.left - previewGap;
  const preferredLeft = availableRight >= previewRect.width || availableRight >= availableLeft
    ? right + previewGap
    : anchorRect.left - previewRect.width - previewGap;
  const left = clamp(
    preferredLeft,
    viewport.left + viewportInset,
    viewport.right - previewRect.width - viewportInset
  );
  const top = clamp(
    anchorRect.top + (anchorRect.height - previewRect.height) / 2,
    viewport.top + viewportInset,
    viewport.bottom - previewRect.height - viewportInset
  );
  previewElement.style.left = `${Math.round(left)}px`;
  previewElement.style.top = `${Math.round(top)}px`;
}

function schedulePreviewPosition() {
  if (!previewElement || previewElement.hidden || positionFrame) return;
  positionFrame = requestAnimationFrame(positionLinkImagePreview);
}

function clearTouchCloseWatcher() {
  const watcher = touchCloseWatcher;
  touchCloseWatcher = null;
  watcher?.destroy?.();
}

function startTouchCloseWatcher() {
  clearTouchCloseWatcher();
  if (typeof window.CloseWatcher !== "function") return;
  try {
    const watcher = new window.CloseWatcher();
    touchCloseWatcher = watcher;
    watcher.addEventListener("close", () => {
      if (touchCloseWatcher === watcher) touchCloseWatcher = null;
      hideLinkImagePreview();
    }, { once: true });
  } catch {
    touchCloseWatcher = null;
  }
}

function hideLinkImagePreview() {
  clearTimeout(openTimer);
  openTimer = 0;
  requestToken += 1;
  activeAnchor = null;
  activeSource = "";
  activePreviewMode = "";
  clearTouchCloseWatcher();
  if (positionFrame) cancelAnimationFrame(positionFrame);
  positionFrame = 0;
  if (!previewElement) return;
  previewElement.classList.remove("is-visible");
  previewElement.hidden = true;
}

function revealLinkImagePreview(anchor, source, token) {
  if (token !== requestToken || anchor !== activeAnchor || source !== activeSource) return;
  const preview = ensurePreviewElement(anchor);
  preview.classList.toggle("user-portrait-preview", anchor.classList.contains("bey-character-link"));
  previewImage.src = source;
  preview.hidden = false;
  preview.classList.remove("is-visible");
  positionLinkImagePreview();
  requestAnimationFrame(() => {
    if (token === requestToken && anchor === activeAnchor && !preview.hidden) {
      preview.classList.add("is-visible");
    }
  });
}

function loadLinkImagePreview(anchor, source, token) {
  const loader = new window.Image();
  loader.decoding = "async";
  loader.addEventListener("load", () => revealLinkImagePreview(anchor, source, token), { once: true });
  loader.addEventListener("error", () => {
    failedSources.add(source);
    if (token === requestToken) hideLinkImagePreview();
  }, { once: true });
  loader.src = source;
}

function showLinkImagePreview(anchor, { delay = hoverDelay, mode = "pointer" } = {}) {
  const source = previewSourceForAnchor(anchor);
  const series = anchor.dataset.imagePreviewSeries;
  const needsSeries = !source && series && !BeystadiumDataStore.isSeriesLoaded(series);
  if ((!source && !needsSeries) || failedSources.has(source)) {
    hideLinkImagePreview();
    return false;
  }
  if (activeAnchor && activeAnchor !== anchor) hideLinkImagePreview();
  clearTimeout(openTimer);
  activeAnchor = anchor;
  activeSource = source;
  activePreviewMode = mode;
  if (mode === "touch") startTouchCloseWatcher();
  else clearTouchCloseWatcher();
  const token = ++requestToken;
  openTimer = window.setTimeout(async () => {
    openTimer = 0;
    if (needsSeries) await BeystadiumDataStore.ensureSeries(series, { background: true });
    if (token !== requestToken || !anchor.isConnected) return;
    const readySource = source || previewSourceForAnchor(anchor);
    if (!readySource || failedSources.has(readySource)) {
      hideLinkImagePreview();
      return;
    }
    activeSource = readySource;
    loadLinkImagePreview(anchor, readySource, token);
  }, delay);
  return true;
}

function handlePreviewScroll() {
  if (activePreviewMode === "touch") {
    hideLinkImagePreview();
    return;
  }
  schedulePreviewPosition();
}

function initializeImageLinkPreviews() {
  if (initialized) return;
  initialized = true;
  document.addEventListener("pointerdown", event => {
    lastInputMethod = event.pointerType === "touch" ? "touch" : "pointer";
  }, true);
  document.addEventListener("pointerover", event => {
    if (!fineHover.matches || event.pointerType === "touch") return;
    const anchor = previewAnchorFrom(event.target);
    if (!anchor || anchor.contains(event.relatedTarget)) return;
    showLinkImagePreview(anchor);
  }, true);
  document.addEventListener("pointerout", event => {
    if (!fineHover.matches || event.pointerType === "touch") return;
    const anchor = previewAnchorFrom(event.target);
    if (!anchor || anchor !== activeAnchor || anchor.contains(event.relatedTarget)) return;
    if (anchor.contains(document.activeElement)) return;
    hideLinkImagePreview();
  }, true);
  document.addEventListener("focusin", event => {
    const anchor = previewAnchorFrom(event.target);
    if (!anchor || lastInputMethod === "touch") return;
    showLinkImagePreview(anchor, { delay: 0 });
  }, true);
  document.addEventListener("focusout", event => {
    const anchor = previewAnchorFrom(event.target);
    if (!anchor || anchor !== activeAnchor || anchor.contains(event.relatedTarget)) return;
    if (fineHover.matches && anchor.matches(":hover")) return;
    hideLinkImagePreview();
  }, true);
  document.addEventListener("click", event => {
    const anchor = previewAnchorFrom(event.target);
    if (!anchor) {
      hideLinkImagePreview();
      return;
    }
    const explicitPreviewTrigger = anchor.classList.contains("image-preview-trigger");
    if (!explicitPreviewTrigger) {
      hideLinkImagePreview();
      return;
    }
    const source = previewSourceForAnchor(anchor);
    if (!source || failedSources.has(source)) {
      hideLinkImagePreview();
      return;
    }
    if (activePreviewMode === "touch" && anchor === activeAnchor && source === activeSource) {
      hideLinkImagePreview();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    showLinkImagePreview(anchor, { delay: 0, mode: "touch" });
  }, true);
  document.addEventListener("keydown", event => {
    if (event.key === "Tab" || event.key.startsWith("Arrow")) lastInputMethod = "keyboard";
    if (event.key !== "Escape" || !previewElement || previewElement.hidden) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    hideLinkImagePreview();
  }, true);
  document.addEventListener("scroll", handlePreviewScroll, { capture: true, passive: true });
  window.addEventListener("hashchange", hideLinkImagePreview);
  window.addEventListener("resize", schedulePreviewPosition, { passive: true });
  window.visualViewport?.addEventListener("resize", schedulePreviewPosition, { passive: true });
  window.visualViewport?.addEventListener("scroll", handlePreviewScroll, { passive: true });
}

export {
  hideLinkImagePreview,
  initializeImageLinkPreviews
};
