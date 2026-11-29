import { classicBattleTypeLabels } from "./catalog-filter-core.js";

const catalogFacetGroups = [
  { id: "system", label: "시스템", series: "metal fight", scopes: ["all", "bey"], options: [
    ["hybrid", "하이브리드"], ["4d", "4D"], ["synchrome", "싱크롬"]
  ] },
  { id: "line", label: "라인", series: "x", scopes: ["all", "bey", "parts"], options: [
    ["basic", "베이직라인"], ["unique", "유니크라인"], ["custom", "커스텀라인"]
  ] },
  { id: "type", label: "타입", options: Object.entries(classicBattleTypeLabels) },
  { id: "spin", label: "회전", options: [
    ["right", "우회전"], ["left", "좌회전"], ["dual", "양회전"]
  ] }
];

const catalogItemScopes = ["bey", "parts"];
const catalogFacetAvailable = (facet, series, scope) => (!facet.series || series === facet.series) &&
  (facet.scopes || catalogItemScopes).includes(scope);

const normalizeCatalogFacets = (filters, series, scope) => Object.fromEntries(catalogFacetGroups
  .filter(facet => catalogFacetAvailable(facet, series, scope) && facet.options.some(([value]) => value === filters?.[facet.id]))
  .map(({ id }) => [id, filters[id]]));

export { catalogFacetAvailable, catalogFacetGroups, normalizeCatalogFacets };
