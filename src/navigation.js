import { appState } from "#app/state";
import { appServices } from "#app/services";
import { catalogCoreItemsById, toolsItemsById } from "#app/data-store";
import {
  isDetailRoute,
  isPrimaryRoute,
  normalizeRoute,
  parseRouteFromHash,
  routeSnapshot,
  serializeRoute
} from "#app/route-parser";

const currentPathWithSearch = () => `${window.location.pathname}${window.location.search}`;
const rememberPrimaryRoute = route => {
  if (isPrimaryRoute(route)) appState.routing.lastPrimary = routeSnapshot(route) || { type: "overview" };
};
function syncModalOriginRoute(route = {}, { explicit = false } = {}) {
  if (isDetailRoute(route)) {
    if (!appState.modal.originRoute) {
      const currentRoute = parseRouteFromHash(window.location.hash);
      appState.modal.originRoute = isPrimaryRoute(currentRoute) ? routeSnapshot(currentRoute) : routeSnapshot(appState.routing.lastPrimary);
      appState.modal.originExplicit = Boolean(explicit && appState.modal.originRoute);
    } else if (explicit) {
      appState.modal.originExplicit = true;
    }
    return;
  }
  if (isPrimaryRoute(route)) {
    rememberPrimaryRoute(route);
    appState.modal.originRoute = null;
    appState.modal.originExplicit = false;
  }
}
const detailModalRouteOptions = (options = {}, keys = []) => Object.fromEntries(keys
  .map(key => [key, options[key]])
  .filter(([, value]) => value));
const detailModalFallbackCloseRoute = (context = appState.modal.detailContext) => {
  const options = context?.options || {};
  if (options.backRelease) return {
    type: "category-release",
    options: detailModalRouteOptions(options, ["region", "series", "releaseQuery", "releaseSort"])
  };
  if (options.fromAnimeList) return {
    type: "category-anime-episodes",
    options: detailModalRouteOptions(options, ["animeSeason", "animeQuery"])
  };
  const id = context?.id || "";
  if (catalogCoreItemsById.has(id) || toolsItemsById.has(id)) return { type: "catalog", scope: "all" };
  return { type: "overview" };
};
const getModalCloseRoute = () => routeSnapshot(appState.modal.originRoute)
  || detailModalFallbackCloseRoute(appState.modal.detailContext);
const clearModalOriginRoute = () => {
  appState.modal.originRoute = null;
  appState.modal.originExplicit = false;
};
const stabilizePrimaryRouteScroll = () => requestAnimationFrame(() => {
  if (!appServices.modal?.open) window.scrollTo(0, 0);
});
const appliedRouteKey = route => `${currentPathWithSearch()}${serializeRoute(route)}`;
function navigateToRoute(route, { replace = false, apply = true, preserveScroll = false, preserveSearch = false } = {}) {
  const normalizedRoute = normalizeRoute(route);
  if (!apply && isPrimaryRoute(normalizedRoute) && appServices.modal?.open && appServices.modal.dataset.presentation === "sheet") {
    // Background filters remain live without replacing the open detail's address.
    rememberPrimaryRoute(normalizedRoute);
    appState.modal.originRoute = routeSnapshot(normalizedRoute);
    return Promise.resolve(true);
  }
  syncModalOriginRoute(normalizedRoute, { explicit: isDetailRoute(normalizedRoute) });
  const nextUrl = `${currentPathWithSearch()}${serializeRoute(normalizedRoute)}`;
  if (`${currentPathWithSearch()}${window.location.hash}` !== nextUrl) {
    try {
      history[replace ? "replaceState" : "pushState"](null, "", nextUrl);
    } catch {
      // Embedded browsers can deny history writes; route application remains authoritative.
    }
  }
  if (!apply) return Promise.resolve(true);
  const result = appServices.applyRoute(normalizedRoute, { preserveScroll, preserveSearch });
  result?.catch?.(error => console.error(error));
  return result;
}
const routeIfNeeded = route => {
  if (appState.routing.applying) return false;
  navigateToRoute(route);
  return true;
};

export {
  appliedRouteKey,
  clearModalOriginRoute,
  currentPathWithSearch,
  getModalCloseRoute,
  navigateToRoute,
  rememberPrimaryRoute,
  routeIfNeeded,
  stabilizePrimaryRouteScroll,
  syncModalOriginRoute
};
