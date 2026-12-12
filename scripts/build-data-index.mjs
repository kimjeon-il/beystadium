import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

import { animeInfo } from "../data/source/anime.mjs";
import { beyItems, partItems } from "../data/source/catalog.mjs";
import { productItems } from "../data/source/products.mjs";
import { rareBeyGetItems } from "../data/source/rare-bey-get.mjs";
import { bookItems, gameItems, toolsItems } from "../data/source/secondary.mjs";
import { characterUsageGroups } from "../src/character-usage.js";
import { resolveProductComposition, resolveProductDisplayName } from "../src/product-relations-core.js";

const VERSION = "20261213-catalog";
const X_SERIES_VERSION = "20261130-x-catalog-korean-names";
const ANIME_VERSION = VERSION;
const SERIES_SLUGS = {
  topblade: "topblade",
  "metal fight": "metal-fight",
  burst: "burst",
  x: "x"
};
const SERIES_ORDER = ["topblade", "metal fight", "burst", "x"];
const CHUNK_CODES = { topblade: "t", "metal-fight": "m", burst: "b", x: "x", anime: "a", common: "o" };
const ANIME_EPISODE_PREFIXES = {
  topblade: "TOPBLADE-EPISODE",
  "topblade-v": "TOPBLADE-V-EPISODE",
  gblade: "GBLADE-EPISODE",
  "metal-fight": "METAL-FIGHT-EPISODE",
  "metal-fight-2": "METAL-FIGHT-2-EPISODE",
  "metal-fight-4d": "METAL-FIGHT-4D-EPISODE",
  "metal-fight-zerog": "METAL-FIGHT-ZEROG-EPISODE",
  burst: "BURST-EPISODE",
  "burst-god": "BURST-GOD-EPISODE",
  "burst-cho-z": "BURST-CHO-Z-EPISODE",
  "burst-gachi": "BURST-GACHI-EPISODE",
  "burst-superking": "BURST-SUPERKING-EPISODE",
  "burst-db": "BURST-DB-EPISODE",
  "beyblade-x": "BEYBLADE-X-EPISODE",
  "beyblade-x-2": "BEYBLADE-X-2-EPISODE",
  "beyblade-x-3": "BEYBLADE-X-3-EPISODE"
};

const sourceData = {
  animeInfo,
  beyItems,
  bookItems,
  gameItems,
  partItems,
  productItems,
  rareBeyGetItems,
  toolsItems
};
const jsonText = value => `${JSON.stringify(value)}\n`;
const unique = values => [...new Set(values.filter(Boolean))];
const runtimeItem = item => {
  const { addressSlug: _addressSlug, ...value } = item;
  return value;
};
const released = release => release && release.status !== "unreleased" && Boolean(
  release.no || release.name || release.releaseDate || release.release
);
const episodeIds = info => {
  const counts = new Map();
  return (info.episodes || []).map(episode => {
    const count = (counts.get(episode.season) || 0) + 1;
    counts.set(episode.season, count);
    const prefix = ANIME_EPISODE_PREFIXES[episode.season];
    const episodeNumber = episode.season === "beyblade-x-3" ? Number(episode.no.replace(/화$/, "")) : count;
    return prefix && episodeNumber > 0 ? `${prefix}-${episodeNumber}` : "";
  });
};
const chunkCode = chunk => CHUNK_CODES[chunk] || chunk;
const compactRelease = release => release ? [
  release.status || "",
  release.no || "",
  release.name || "",
  release.sale || "",
  release.kind || "",
  release.releaseDate || release.release || "",
  release.price ?? ""
] : null;
const catalogSearchEntry = (item, chunk, order) => [
  "c", chunkCode(chunk), item.id, item.series || "", item.type || "", item.structure || "",
  item.name || "", item.jpName || "", item.en || "", item.sub || "", item.no || "",
  item.productNo || "", item.category || "", item.battleType || "", item.spin || "",
  item.xLine || "", item.xBladeRole || "", item.searchTags || null, item.desc || "", order
];
const toolsSearchEntry = (item, chunk, order) => [
  "t", chunkCode(chunk), item.id, item.series || "", item.type || "", item.name || "",
  item.jpName || "", item.en || "", item.no || "", item.productNo || "", item.category || "",
  item.desc || "", order
];
const catalogItemText = item => item
  ? [item.name, item.jpName, item.en, item.sub, item.no, item.productNo].filter(Boolean).join(" ")
  : "";
const productCompositionSearchText = (item, catalogById) => unique(
  Object.values(item.releases || {}).flatMap(release => (release?.composition || []).flatMap(entry => [
    entry.name,
    catalogItemText(catalogById.get(entry.target))
  ]))
).join(" ");
const productSearchEntry = (item, chunk, order, catalogById) => [
  "p", chunkCode(chunk), item.id, item.series || "", item.no || "", item.name || "", order,
  compactRelease(item.releases?.kr), compactRelease(item.releases?.jp),
  productCompositionSearchText(item, catalogById)
];
const animeSearchEntry = (episode, id, index) => [
  "a", id, index, episode.no || "", episode.season || "", episode.titles?.kr || "",
  episode.titles?.jp || "", episode.airDates?.kr || "", episode.airDates?.jp || "", episode.note || ""
];

function buildSeriesChunks(data) {
  const productSeriesById = new Map(data.productItems.map(item => [item.id, item.series]));
  return Object.fromEntries(SERIES_ORDER.map(series => {
    const seriesRareItems = data.rareBeyGetItems.filter(entry => {
      const ids = unique([entry.productId, ...(entry.productIds || [])]);
      return ids.some(id => productSeriesById.get(id) === series);
    });
    return [series, {
      series,
      beyItems: data.beyItems.filter(item => item.series === series).map(runtimeItem),
      partItems: data.partItems.filter(item => item.series === series).map(runtimeItem),
      productItems: data.productItems.filter(item => item.series === series).map(runtimeItem),
      toolsItems: data.toolsItems.filter(item => item.series === series).map(runtimeItem),
      rareBeyGetItems: seriesRareItems
    }];
  }));
}

function buildSearchChunks(chunks, data) {
  const catalogById = new Map([
    ...data.beyItems,
    ...data.partItems,
    ...data.toolsItems
  ].map(item => [item.id, item]));
  const searchChunks = {};

  for (const series of SERIES_ORDER) {
    const chunk = SERIES_SLUGS[series];
    const payload = chunks[series];
    const search = [];
    payload.beyItems.forEach((item, order) => search.push(catalogSearchEntry(item, chunk, order)));
    payload.partItems.forEach((item, order) => {
      search.push(catalogSearchEntry(item, chunk, payload.beyItems.length + order));
    });
    payload.productItems.forEach((item, order) => {
      if (!item.lineupOnly) search.push(productSearchEntry(item, chunk, order, catalogById));
    });
    payload.toolsItems.forEach((item, order) => search.push(toolsSearchEntry(item, chunk, order)));
    searchChunks[chunk] = { search };
  }

  searchChunks.common = {
    search: [
      ...data.bookItems.map((item, order) => [
        "k", item.id, item.name || "", item.en || "", item.category || "", item.desc || "", order, item.volume || null
      ]),
      ...data.gameItems.map((item, order) => [
        "g", item.id, item.name || "", item.en || "", item.category || "", item.desc || "", order
      ])
    ]
  };
  searchChunks.anime = {
    search: episodeIds(data.animeInfo).flatMap((id, index) => id
      ? [animeSearchEntry(data.animeInfo.episodes[index], id, index)]
      : [])
  };
  return searchChunks;
}

function buildRegistry(chunks, data) {
  const items = [];
  for (const series of SERIES_ORDER) {
    const slug = SERIES_SLUGS[series];
    const code = chunkCode(slug);
    const payload = chunks[series];
    [payload.beyItems, payload.partItems, payload.productItems, payload.toolsItems]
      .flat()
      .forEach(item => items.push([item.id, code]));
  }
  data.bookItems.forEach(item => items.push([item.id, chunkCode("common")]));
  data.gameItems.forEach(item => items.push([item.id, chunkCode("common")]));
  data.animeInfo.characters.filter(character => character.id).forEach(character => items.push([character.id, chunkCode("anime")]));
  (data.animeInfo.mediaBeys || []).forEach(item => items.push([item.id, chunkCode("anime")]));
  episodeIds(data.animeInfo).filter(Boolean).forEach(id => items.push([id, chunkCode("anime")]));
  return { items };
}

function homeNews(data) {
  const ids = episodeIds(data.animeInfo);
  const latest = rows => rows.filter(row => row.id && row.name && /^\d{4}-\d{2}-\d{2}$/.test(row.date))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return [
    latest(data.animeInfo.episodes.map((e, i) => ({
      id: ids[i], name: e.titles.kr && [e.no, e.titles.kr].filter(Boolean).join(" "), date: e.airDates.kr, label: "최근 방영"
    }))),
    latest(data.bookItems.filter(item => item.volume?.region === "kr").map(item => ({
      id: item.id, name: item.name, date: item.volume.date, label: "최근 출간"
    })))
  ].filter(Boolean);
}

function homeMonths(data) {
  const imagesById = new Map([...data.beyItems, ...data.toolsItems].map(item => [item.id, item.image]));
  const months = {};
  data.productItems
    .filter(item => !item.lineupOnly && item.releases?.kr)
    .map(item => ({ item, release: item.releases.kr }))
    .filter(({ release }) => release.status !== "unreleased" && /^\d{4}-\d{2}(?:-\d{2})?$/.test(release.releaseDate))
    .sort((a, b) => b.release.releaseDate.localeCompare(a.release.releaseDate))
    .forEach(({ item, release }) => {
      const rows = months[release.releaseDate.slice(0, 7)] ||= [];
      if (rows.length >= 3) return;
      // Some legacy catalog records still name a file that was never shipped.
      const image = [release.image, item.image, ...resolveProductComposition(item, "kr", release)
        .map(part => imagesById.get(part.target))]
        .find(path => path && existsSync(new URL("../" + path, import.meta.url)));
      rows.push({
        no: release.no, kind: release.kind,
        id: item.id,
        name: resolveProductDisplayName(item, "kr"),
        date: release.releaseDate,
        image: image || ""
      });
    });
  return Object.values(months);
}

function buildManifest(chunks, data, months) {
  return {
    version: VERSION,
    homeReleases: months[0] || [],
    homeArchive: months.length > 1 ? "./data/runtime/months.json?v=" + VERSION : "",
    homeNews: homeNews(data),
    series: SERIES_ORDER.map(series => SERIES_SLUGS[series]),
    chunks: Object.fromEntries(SERIES_ORDER.map(series => {
      const slug = SERIES_SLUGS[series];
      return [slug, `./data/runtime/series/${slug}.json?v=${slug === "x" ? X_SERIES_VERSION : VERSION}`];
    })),
    searchChunks: {
      topblade: './data/runtime/search/topblade.json?v=' + VERSION,
      "metal-fight": `./data/runtime/search/metal-fight.json?v=${VERSION}`,
      burst: `./data/runtime/search/burst.json?v=${VERSION}`,
      x: `./data/runtime/search/x.json?v=${X_SERIES_VERSION}`,
      common: `./data/runtime/search/common.json?v=${VERSION}`,
      anime: `./data/runtime/search/anime.json?v=${VERSION}`
    },
    registryChunk: `./data/runtime/registry.json?v=${VERSION}-media-beys`,
    animeChunk: `./data/runtime/anime.json?v=${ANIME_VERSION}`,
    availableReleaseSeries: Object.fromEntries(["kr", "jp"].map(region => [
      region,
      SERIES_ORDER.filter(series => chunks[series].productItems.some(item => released(item.releases?.[region])))
    ]))
  };
}

export function buildRuntimeData(data = sourceData) {
  const chunks = buildSeriesChunks(data);
  const months = homeMonths(data);
  const usedBeyIds = new Set(data.animeInfo.characters.flatMap(character =>
    characterUsageGroups(character).flatMap(group => group.beyIds || [])));
  return {
    anime: {
      ...data.animeInfo,
      beyNamesById: Object.fromEntries(data.beyItems
        .filter(item => usedBeyIds.has(item.id))
        .map(item => [item.id, item.name]))
    },
    chunks,
    manifest: buildManifest(chunks, data, months),
    archive: months.slice(1),
    registry: buildRegistry(chunks, data),
    searchChunks: buildSearchChunks(chunks, data)
  };
}

function generatedFiles(runtime) {
  const files = new Map([
    ["data/runtime/index.json", runtime.manifest],
    ["data/runtime/months.json", runtime.archive],
    ["data/runtime/registry.json", runtime.registry],
    ["data/runtime/anime.json", runtime.anime]
  ]);
  for (const [series, payload] of Object.entries(runtime.chunks)) {
    files.set(`data/runtime/series/${SERIES_SLUGS[series]}.json`, payload);
  }
  for (const [chunk, payload] of Object.entries(runtime.searchChunks)) {
    files.set(`data/runtime/search/${chunk}.json`, payload);
  }
  return files;
}

export async function buildGeneratedData() {
  const runtime = buildRuntimeData();
  await mkdir(new URL("../data/runtime/series/", import.meta.url), { recursive: true });
  await mkdir(new URL("../data/runtime/search/", import.meta.url), { recursive: true });
  for (const [path, payload] of generatedFiles(runtime)) {
    await writeFile(new URL(`../${path}`, import.meta.url), jsonText(payload));
  }
  return runtime;
}

export async function checkGeneratedData({ read = readFile } = {}) {
  const mismatches = [];
  for (const [path, payload] of generatedFiles(buildRuntimeData())) {
    try {
      const current = await read(new URL(`../${path}`, import.meta.url), "utf8");
      if (current.replace(/\r\n/g, "\n") !== jsonText(payload)) mismatches.push(path);
    } catch {
      mismatches.push(path);
    }
  }
  if (mismatches.length) throw new Error(`Generated data is stale: ${mismatches.join(", ")}`);
  return true;
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const command = process.argv[2] || "--check";
  if (command === "--build") {
    await buildGeneratedData();
    console.log("Runtime data rebuilt.");
  } else if (command === "--check") {
    await checkGeneratedData();
    console.log("Generated data is current.");
  } else {
    throw new Error(`Unknown command: ${command}`);
  }
}
