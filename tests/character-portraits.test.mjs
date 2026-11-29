import assert from "node:assert/strict";
import test from "node:test";
import * as usage from "../src/character-usage.js";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";

const character = {
  id: "CHARACTER-METAL-FIGHT-KANG-TA", name: "강타", season: "metal-fight",
  image: "4d.png", portraits: [
    { season: "metal-fight-4d", image: "4d.png" },
    { season: "metal-fight", image: "first.png" },
    { season: "metal-fight-2", image: "galaxy-box.png" }
  ],
  usages: [
    { season: "metal-fight", beys: ["Storm"], beyIds: ["S"] },
    { season: "metal-fight-2", beys: ["Galaxy"], beyIds: ["G"] }
  ]
};

test("portraits use the latest representative and the exact selected season without changing appearances", () => {
  assert.equal(typeof usage.characterPortraitImage, "function");
  assert.equal(typeof usage.characterPortraits, "function");
  const before = JSON.stringify(character);
  assert.equal(usage.characterPortraitImage(character), "4d.png");
  assert.equal(usage.characterPortraitImage(character, "metal-fight-2"), "galaxy-box.png");
  assert.deepEqual(usage.characterPortraits(character).map(p => p.season), ["metal-fight", "metal-fight-2", "metal-fight-4d"]);
  assert.equal(usage.characterForSeason(character, "metal-fight").image, "first.png");
  assert.equal(usage.characterForSeason(character, "metal-fight-2").image, "galaxy-box.png");
  assert.equal(usage.characterForSeason(character, "metal-fight-4d"), null);
  assert.equal(JSON.stringify(character), before);
});

test("missing seasonal art never borrows a different season and legacy text-only identities remain intact", () => {
  assert.equal(typeof usage.characterPortraitImage, "function");
  const partial = { ...character, portraits: [{ season: "metal-fight-4d", image: "4d.png" }] };
  assert.equal(usage.characterPortraitImage(partial, "metal-fight-2"), "");
  assert.equal(usage.characterForSeason(partial, "metal-fight-2").image, "");
  const unscoped = { id: "Y", series: "metal fight", portraits: partial.portraits, additionalUsage: { beys: [], beyIds: [] } };
  assert.equal(usage.characterForSeason(unscoped, "metal-fight-4d"), null);
  assert.equal(usage.characterPortraitImage(unscoped), "4d.png");
  const legacy = { id: "X", name: "구이수", season: "beyblade-x", beys: [] };
  assert.equal(usage.characterPortraitImage(legacy), "");
  assert.deepEqual(usage.characterPortraits(legacy), []);
  assert.equal(usage.characterForSeason(legacy, "beyblade-x"), legacy);
});

test("all 61 identities have researched image status and runtime portraits contain only verified local assets", async () => {
  const { metalFightCharacterImages } = await import("../data/source/metal-fight-character-images.mjs");
  const { animeInfo } = await import("../data/source/anime.mjs");
  const characters = animeInfo.characters.filter(c => c.id.startsWith("CHARACTER-METAL-FIGHT-"));
  assert.equal(characters.length, 61);
  assert.deepEqual(metalFightCharacterImages.map(c => c.id).sort(), characters.map(c => c.id).sort());
  for (const record of metalFightCharacterImages) {
    const current = characters.find(c => c.id === record.id);
    assert.equal(record.name, current.name);
    assert.ok(record.portraits.length || record.missingReason, record.name);
    assert.equal(new Set(record.portraits.map(p => p.season)).size, record.portraits.length, record.name);
    for (const portrait of record.portraits) {
      assert.match(portrait.sourcePage, /^https:\/\//, record.name);
      assert.match(portrait.sourceImage, /^https:\/\//, record.name);
      assert.ok(portrait.packageSource || portrait.selectionNote, record.name);
      if (portrait.packageSource) assert.match(portrait.packageSource, /^https:\/\//, record.name);
      if (portrait.packageImage) assert.match(portrait.packageImage, /^https:\/\//, record.name);
      assert.ok(["original-alpha", "imagegen-cutout", "imagegen-retouch"].includes(portrait.processing), record.name);
      assert.match(portrait.image, /^assets\/images\/metal-fight\/characters\/[a-z0-9-]+\/metal-fight(?:-2|-4d|-zerog)?\.png$/);
      const bytes = await readFile(new URL(`../${portrait.image}`, import.meta.url));
      assert.equal(createHash("sha256").update(bytes).digest("hex"), portrait.outputSha256, portrait.image);
      assert.equal(bytes.subarray(1, 4).toString(), "PNG", portrait.image);
      const chunks = [];
      for (let offset = 8; offset + 12 <= bytes.length;) {
        const length = bytes.readUInt32BE(offset);
        chunks.push(bytes.toString("ascii", offset + 4, offset + 8));
        offset += length + 12;
      }
      assert.ok([4, 6].includes(bytes[25]) || chunks.includes("tRNS"), `No alpha channel: ${portrait.image}`);
    }
    if (record.portraits.length) {
      assert.deepEqual(current.portraits, record.portraits.map(({ season, image }) => ({ season, image })));
      assert.equal(current.image, usage.characterPortraits(current).at(-1).image);
    } else {
      assert.equal(current.image, undefined);
      assert.equal(current.portraits, undefined);
    }
  }
  const kang = characters.find(c => c.name === "강타");
  assert.match(usage.characterPortraitImage(kang, "metal-fight-2"), /kang-ta\/metal-fight-2\.png$/);
  const prefix = "assets/images/metal-fight/characters/";
  const files = await readdir(new URL(`../${prefix}`, import.meta.url), { recursive: true });
  assert.deepEqual(files.filter(path => path.endsWith(".png")).map(path => prefix + path.replaceAll("\\", "/")).sort(),
    metalFightCharacterImages.flatMap(c => c.portraits.map(p => p.image)).sort(), "Unselected image must stay in research cache");
});
