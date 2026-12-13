import { escapeAttributeValue, escapeHtml } from "#app/markup-core";

const dropdownButtonMarkup = ({ value = "", label = "", active = false, dataAttr, summaryLabel = "" }) => {
  const summary = summaryLabel ? ` data-summary-label="${escapeAttributeValue(summaryLabel)}"` : "";
  return `<button type="button" class="ui-dropdown-item ${active ? "active" : ""}" ${dataAttr}="${escapeAttributeValue(value)}"${summary}>${escapeHtml(label)}</button>`;
};
const segmentButtonMarkup = ({ value = "", label = "", active = false, dataAttr }) =>
  `<button type="button" class="ui-segment${active ? " active" : ""}" ${dataAttr}="${escapeAttributeValue(value)}" aria-pressed="${active ? "true" : "false"}">${escapeHtml(label)}</button>`;
const regionLabels = { kr: "한국", jp: "일본" };
const regionTabsMarkup = (region, dataAttr, label) =>
  `<div class="release-region-tabs ui-segment-group" role="group" aria-label="${label}">
    ${Object.entries(regionLabels).map(([value, name]) =>
      segmentButtonMarkup({ value, label: name, active: region === value, dataAttr })).join("")}
  </div>`;

const paginationButtons = ({ currentPage, totalPages, dataAttr, buttonClass, stepClass, navClass = "", gapClass = "catalog-page-gap", label }) => {
  if (totalPages <= 1) return "";
  const pages = [];
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  for (let page = start; page <= end; page += 1) pages.push(page);
  const navClassName = `catalog-pagination-nav${navClass ? ` ${navClass}` : ""}`;
  const pageButtons = pages.map(page => `
    <button class="ui-button ${buttonClass}${page === currentPage ? " active" : ""}" type="button" ${dataAttr}="${page}"${page === currentPage ? " aria-current=\"page\"" : ""}>${page}</button>`).join("");
  return `<nav class="${navClassName}" aria-label="${label}">
    <button class="ui-button ${stepClass}" type="button" ${dataAttr}="${currentPage - 1}" ${currentPage <= 1 ? "disabled" : ""}>이전</button>
    ${start > 1 ? `<button class="ui-button ${buttonClass}" type="button" ${dataAttr}="1">1</button>${start > 2 ? `<span class="${gapClass}">…</span>` : ""}` : ""}
    ${pageButtons}
    ${end < totalPages ? `${end < totalPages - 1 ? `<span class="${gapClass}">…</span>` : ""}<button class="ui-button ${buttonClass}" type="button" ${dataAttr}="${totalPages}">${totalPages}</button>` : ""}
    <span class="pagination-status" role="status" aria-label="${currentPage}/${totalPages} 페이지">${currentPage}/${totalPages}</span>
    <button class="ui-button ${stepClass}" type="button" ${dataAttr}="${currentPage + 1}" ${currentPage >= totalPages ? "disabled" : ""}>다음</button>
  </nav>`;
};

const queryChipMarkup = queryOrEntries => {
  const entries = (Array.isArray(queryOrEntries) ? queryOrEntries : [{ label: queryOrEntries }])
    .map(entry => typeof entry === "string" ? { label: entry } : entry || {})
    .map(entry => ({ key: String(entry.key || ""), label: String(entry.label || "").trim(), filter: entry.filter }))
    .filter(entry => entry.label);
  return entries.map(entry => {
    const keyAttribute = entry.key ? ` data-query-chip-key="${escapeAttributeValue(entry.key)}"` : "";
    const removeLabel = `${entry.filter ? "필터" : "검색어"} “${entry.label}” 제거`;
    return `<button type="button" class="ui-chip-button active-query-chip" data-clear-query${keyAttribute} aria-label="${escapeAttributeValue(removeLabel)}">
      <span class="active-query-chip__value">${escapeHtml(entry.label)}</span>
      <span class="active-query-chip__remove" aria-hidden="true"></span>
    </button>`;
  }).join("");
};

export {
  dropdownButtonMarkup,
  paginationButtons,
  regionLabels,
  regionTabsMarkup,
  queryChipMarkup,
  segmentButtonMarkup
};
