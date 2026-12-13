import { paginationButtons } from "#app/ui-markup";
import { appServices } from "#app/services";

const openCatalogCard = card => {
  appServices.queueModalTransition("list");
  if (card.dataset.productId) appServices.openProductEntry(card.dataset.productId);
  else if (card.dataset.toolsId) appServices.openToolsDetail(card.dataset.toolsId);
  else if (card.dataset.bookId) appServices.openBookDetail(card.dataset.bookId);
  else if (card.dataset.gameId) appServices.openGameDetail(card.dataset.gameId);
  else if (card.dataset.animeEpisodeId) appServices.openAnimeEpisodeDetail(card.dataset.animeEpisodeId);
  else if (card.dataset.id) appServices.openDetail(card.dataset.id);
};
const bindCatalogCardClicks = gridRoot => {
  if (!gridRoot || gridRoot.dataset.catalogCardClicksBound) return;
  gridRoot.dataset.catalogCardClicksBound = "true";
  gridRoot.addEventListener("click", event => {
    const card = event.target.closest("[data-product-id], [data-tools-id], [data-book-id], [data-game-id], [data-anime-episode-id], [data-id]");
    if (!card || !gridRoot.contains(card)) return;
    event.preventDefault();
    openCatalogCard(card);
  });
};
const categoryCollectionRenderKeys = new Map();
const categoryCollectionItemKey = (item, index) => item?.id || item?.name || item?.title || String(index);
const renderCategoryCollectionGrid = ({ cacheKey, renderKey, grid, items, cardTemplate, emptyMarkup, itemKey = categoryCollectionItemKey }) => {
  const itemKeys = items.length
    ? items.map((item, index) => itemKey(item, index)).join("|")
    : `__empty__:${emptyMarkup}`;
  const nextKey = `${renderKey}\n${itemKeys}`;
  if (categoryCollectionRenderKeys.get(cacheKey) !== nextKey) {
    grid.innerHTML = items.length ? items.map(cardTemplate).join("") : emptyMarkup;
    categoryCollectionRenderKeys.set(cacheKey, nextKey);
  }
  bindCatalogCardClicks(grid);
};
const renderCategoryCollection = config => {
  const grid = document.querySelector(config.gridSelector);
  if (!grid) return [];
  const renderKey = config.renderKey();
  config.syncRenderPage(renderKey);
  const visible = config.getVisibleItems();
  const totalPages = Math.max(1, Math.ceil(visible.length / config.pageSize));
  const currentPage = Math.min(Math.max(1, config.getCurrentPage()), totalPages);
  config.setCurrentPage(currentPage);
  const pageStart = (currentPage - 1) * config.pageSize;
  const pageItems = visible.slice(pageStart, pageStart + config.pageSize);
  const count = config.countSelector ? document.querySelector(config.countSelector) : null;
  if (count) count.textContent = visible.length;
  renderCategoryCollectionGrid({
    cacheKey: config.key,
    renderKey,
    grid,
    items: pageItems,
    cardTemplate: config.cardTemplate,
    emptyMarkup: config.emptyMarkup(visible)
  });
  config.afterRender?.(visible);
  config.renderPagination(totalPages);
  return visible;
};

const renderPagination = ({ rootSelector, totalPages, currentPage, ...buttonOptions }) => {
  const root = document.querySelector(rootSelector);
  if (!root) return;
  root.innerHTML = paginationButtons({ currentPage, totalPages, ...buttonOptions });
  root.hidden = totalPages <= 1;
};
const scrollGridIntoView = ({ gridSelector, controlSelector }) => {
  const grid = document.querySelector(gridSelector);
  if (!grid) return;
  const topbarHeight = document.querySelector(".topbar")?.getBoundingClientRect().height || 0;
  const controlHeight = document.querySelector(controlSelector)?.getBoundingClientRect().height || 0;
  const targetTop = grid.getBoundingClientRect().top + window.scrollY - topbarHeight - controlHeight - 18;
  window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
};
export {
  bindCatalogCardClicks,
  openCatalogCard,
  renderCategoryCollection,
  renderPagination,
  scrollGridIntoView
};
