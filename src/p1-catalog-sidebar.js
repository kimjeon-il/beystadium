import { appState } from "#app/state";
import { navigateToRoute } from "#app/navigation";
import { catalogSearch, catalogSearchScope, catalogSeriesFilter } from "#app/ui-elements";
import { catalogFacetGroups, catalogFacetOptions, normalizeCatalogFacets } from "./catalog-facets.js?v=20261129-burst-filters";

const rail = document.querySelector(".catalog-filter-rail");
const mobileBody = document.querySelector(".mobile-filter-sheet__body");
const dropdownOptions = (dropdown, attr) => Array.from(dropdown.querySelectorAll(`button[${attr}]`), button => [
  button.getAttribute(attr), button.textContent.trim()
]);
const seriesOptions = dropdownOptions(catalogSeriesFilter, "data-catalog-series");
const groups = [
  { id: "series", label: "시리즈", options: seriesOptions },
  { id: "scope", label: "분류", options: dropdownOptions(catalogSearchScope, "data-catalog-search-scope") },
  ...catalogFacetGroups
];

const catalogSeriesFilterLabel = series => seriesOptions.find(([value]) => value === series)?.[1] || "";
const catalogFilterState = () => ({
  series: appState.catalog.series || "all",
  scope: appState.catalog.kind || "all",
  filters: appState.catalog.filters
});
const selectCatalogFilter = (state, button) => {
  const group = button.closest("[data-catalog-filter-group]").dataset.catalogFilterGroup;
  const value = button.value;
  const series = group === "series" ? value : state.series;
  const scope = group === "scope" ? value : state.scope;
  const filters = { ...state.filters };
  if (group !== "series" && group !== "scope") filters[group] = value;
  return { series, scope, filters: normalizeCatalogFacets(filters, series, scope) };
};

const filterGroupMarkup = (group, mobile) => {
  const { id, label, options } = group;
  const isFacet = id !== "series" && id !== "scope";
  const buttons = (isFacet ? [["", "전체"], ...options] : options)
    .map(([value, name]) => {
      const attr = mobile
        ? (isFacet ? `data-mobile-filter-query="${value}"` : `data-mobile-filter-${id}="${value}"`)
        : `data-rail-option="${id}" data-rail-value="${value}"`;
      return `<button type="button" class="${mobile ? "ui-dropdown-item" : "catalog-rail-option"}" value="${value}" ${attr} aria-pressed="false">${name}</button>`;
    }).join("");
  const classes = mobile ? "mobile-filter-group" : "catalog-rail-group";
  const groupAttr = mobile ? "data-mobile-filter-group" : "data-rail-group";
  const attrs = `class="${classes}" data-catalog-filter-group="${id}" ${groupAttr}="${id}"${isFacet ? " hidden" : ""}`;
  const choices = `<div class="${mobile ? "mobile-filter-options" : "catalog-rail-options"}">${buttons}</div>`;
  return mobile
    ? `<fieldset ${attrs}><legend>${label}</legend>${choices}</fieldset>`
    : `<section ${attrs} aria-label="${label}"><h4>${label}</h4>${choices}</section>`;
};
const syncCatalogFilterControls = (root, state) => {
  for (const group of groups) {
    const node = root?.querySelector(`[data-catalog-filter-group="${group.id}"]`);
    if (!node) continue;
    const value = state[group.id] ?? state.filters[group.id] ?? "";
    const isFacet = group.id !== "series" && group.id !== "scope";
    const options = new Map(isFacet ? catalogFacetOptions(group, state.series, state.scope) : group.options);
    node.hidden = !options.size;
    for (const button of node.querySelectorAll("button")) {
      const label = options.get(button.value);
      button.hidden = Boolean(button.value) && !label;
      if (label && button.textContent !== label) button.textContent = label;
      const selected = value === button.value;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
  }
};
const syncDesktopCatalogFilters = () => syncCatalogFilterControls(rail, catalogFilterState());
const initializeCatalogFilterControls = () => {
  if (mobileBody) mobileBody.innerHTML = groups.map(group => filterGroupMarkup(group, true)).join("");
  if (!rail) return;
  rail.innerHTML = `<div class="catalog-rail-heading"><h3>필터</h3><button type="button" class="rail-reset">초기화</button></div>${groups.map(group => filterGroupMarkup(group, false)).join("")}`;
  syncDesktopCatalogFilters();
  rail.addEventListener("click", event => {
    if (event.target.closest(".rail-reset")) {
      void navigateToRoute({ type: "catalog", sort: appState.catalog.sort, query: catalogSearch.value.trim() }, { replace: true, preserveScroll: true });
      return;
    }
    const button = event.target.closest("[data-rail-option]");
    if (!button) return;
    const selection = selectCatalogFilter(catalogFilterState(), button);
    void navigateToRoute({
      type: "catalog",
      ...selection,
      sort: appState.catalog.sort,
      page: 1,
      query: catalogSearch.value.trim()
    }, { replace: true, preserveSearch: true, preserveScroll: true });
  });
};

export {
  catalogFilterState,
  catalogSeriesFilterLabel,
  initializeCatalogFilterControls,
  selectCatalogFilter,
  syncCatalogFilterControls,
  syncDesktopCatalogFilters
};
