import assert from "node:assert/strict";
import test from "node:test";

import { isPrimaryRoute, parseRouteFromHash, serializeRoute } from "../src/route-parser.js";
import { searchScopeValues } from "../src/search-scopes.js";

test("every public search scope survives route parsing and serialization", () => {
  for (const scope of searchScopeValues) {
    const hash = serializeRoute({ type: "search", query: "드랜", scope });
    assert.deepEqual(parseRouteFromHash(hash), { type: "search", query: "드랜", scope });
  }
});

test("unknown search scopes normalize to all", () => {
  assert.equal(parseRouteFromHash("#search?q=드랜&scope=unknown").scope, "all");
});

test("manga characters and serials are direct primary routes", () => {
  for (const [hash, type] of [
    ["#manga-character", "category-manga-characters"],
    ["#manga-serial", "category-manga-serials"]
  ]) {
    const route = parseRouteFromHash(hash);
    assert.deepEqual(route, { type });
    assert.equal(isPrimaryRoute(route), true);
    assert.equal(serializeRoute(route), hash);
  }
});
