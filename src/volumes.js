import { bookItems } from "#app/data-store";
import { navigateToRoute } from "#app/navigation";
import { escapeHtml } from "#app/markup-core";

const root = document.querySelector('[data-app-panel="manga-volumes"] .category-page__body');
const labels = { all: "전체 시리즈", topblade: "탑블레이드", "metal fight": "메탈파이트", burst: "버스트", x: "베이블레이드 X" };

function renderVolumes(route) {
  const volumes = bookItems.filter(book => book.volume?.region === route.region);
  const rows = volumes.filter(({ volume }) => route.series === "all" || volume.series === route.series)
    .sort((a, b) => b.volume.date.localeCompare(a.volume.date));
  const regions = [["kr", "한국"], ["jp", "일본"]].map(([region, name]) =>
    `<button type="button" value="${region}" aria-pressed="${region === route.region}">${name}</button>`).join("");
  const choices = Object.entries(labels).filter(([key]) =>
    key === "all" || key === route.series || volumes.some(({ volume }) => volume.series === key))
    .map(([key, name]) => `<option value="${key}"${route.series === key ? " selected" : ""}>${name}</option>`).join("");
  root.innerHTML = `<div class="volume-controls">${regions}<select aria-label="만화 시리즈">${choices}</select></div>
    <div class="volume-list">${rows.map(({ id, name, volume }) =>
      `<a href="#${id}" data-book-id="${id}"><strong>${escapeHtml(name)}</strong><time datetime="${volume.date}">${volume.date.replaceAll("-", ".")}</time></a>`
    ).join("") || '<p class="category-page__empty">등록된 단행본이 없습니다.</p>'}</div>`;
  root.querySelectorAll("button").forEach(button => button.addEventListener("click", () => {
    if (route.region !== button.value) navigateToRoute({ ...route, region: button.value });
  }));
  root.querySelector("select").addEventListener("change", event => navigateToRoute({ ...route, series: event.target.value }));
  root.querySelector(".volume-list").addEventListener("click", event => {
    const link = event.target.closest("[data-book-id]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateToRoute({ type: "detail", id: link.dataset.bookId });
  });
}

export { renderVolumes };
