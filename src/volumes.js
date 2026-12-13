import { tableListDropdownMarkup } from "#app/table-list-view";
import { regionTabsMarkup } from "#app/ui-markup";
import { bookItems } from "#app/data-store";
import { navigateToRoute } from "#app/navigation";
import { escapeHtml } from "#app/markup-core";

const root = document.querySelector('[data-app-panel="manga-volumes"] .category-page__body');
const labels = { all: "전체 시리즈", topblade: "탑블레이드", "metal fight": "메탈파이트", burst: "버스트", x: "베이블레이드 X" };

function renderVolumes(route) {
  const volumes = bookItems.filter(book => book.volume?.region === route.region);
  const rows = volumes.filter(({ volume }) => route.series === "all" || volume.series === route.series)
    .sort((a, b) => b.volume.date.localeCompare(a.volume.date));
  const regions = regionTabsMarkup(route.region, "data-volume-region", "출간 지역");
  const seriesMenu = tableListDropdownMarkup({
    label: labels[route.series],
    entries: Object.entries(labels).filter(([key]) =>
      key === "all" || key === route.series || volumes.some(({ volume }) => volume.series === key)),
    activeValue: route.series,
    dataAttr: "data-volume-series"
  });
  root.innerHTML = `<div class="volume-controls" role="group" aria-label="만화 시리즈">${regions}${seriesMenu}</div>
    <div class="volume-list">${rows.map(({ id, name, volume }) =>
      `<a href="#${id}" data-book-id="${id}"><strong>${escapeHtml(name)}</strong><time datetime="${volume.date}">${volume.date.replaceAll("-", ".")}</time></a>`
    ).join("") || '<p class="category-page__empty">등록된 단행본이 없습니다.</p>'}</div>`;
  root.querySelectorAll("[data-volume-region]").forEach(button => button.addEventListener("click", () => {
    if (route.region !== button.dataset.volumeRegion) navigateToRoute({ ...route, region: button.dataset.volumeRegion });
  }));
  root.querySelectorAll("[data-volume-series]").forEach(button => button.addEventListener("click", async event => {
    const series = button.dataset.volumeSeries;
    button.closest("details").open = false;
    if (series !== route.series) await navigateToRoute({ ...route, series });
    if (event.detail === 0) root.querySelector("summary")?.focus({ preventScroll: true });
  }));
  root.querySelector(".volume-list").addEventListener("click", event => {
    const link = event.target.closest("[data-book-id]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateToRoute({ type: "detail", id: link.dataset.bookId });
  });
}

export { renderVolumes };
