import { burstSystems, catalogBattleTypeLabelsForSeries } from "./catalog-filter-core.js?v=20261129-burst-filters";

const metalSystemOptions = [["hybrid", "하이브리드"], ["4d", "4D"], ["synchrome", "싱크롬"]];
const burstSystemOptions = Object.entries(burstSystems).map(([key, { label }]) => [key, label]);

const catalogFacetGroups = [
  { id: "system", label: "시스템", options: [...metalSystemOptions, ...burstSystemOptions] },
  { id: "line", label: "라인", series: "x", scopes: ["all", "bey", "parts"], options: [
    ["basic", "베이직라인"], ["unique", "유니크라인"], ["custom", "커스텀라인"]
  ] },
  { id: "type", label: "타입", options: Object.entries(catalogBattleTypeLabelsForSeries("all")) },
  { id: "spin", label: "회전", options: [
    ["right", "우회전"], ["left", "좌회전"], ["dual", "양회전"]
  ] }
];

const catalogItemScopes = ["bey", "parts"];
const catalogFacetOptions = (facet, series, scope) => {
  if (facet.id === "system") {
    if (scope === "tools") return [];
    if (series === "burst") return burstSystemOptions;
    return series === "metal fight" && scope !== "parts" ? metalSystemOptions : [];
  }
  if ((facet.series && series !== facet.series) || !(facet.scopes || catalogItemScopes).includes(scope)) return [];
  return facet.id === "type" ? Object.entries(catalogBattleTypeLabelsForSeries(series)) : facet.options;
};

const normalizeCatalogFacets = (filters, series, scope) => Object.fromEntries(catalogFacetGroups
  .filter(facet => catalogFacetOptions(facet, series, scope).some(([value]) => value === filters?.[facet.id]))
  .map(({ id }) => [id, filters[id]]));

export { catalogFacetGroups, catalogFacetOptions, normalizeCatalogFacets };
