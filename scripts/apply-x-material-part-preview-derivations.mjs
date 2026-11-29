import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { xPartPreviewMappings } from "../data/source/x-part-previews.mjs";

const manifestPath = "data/source/x-part-preview-color-derivations.json";
const outputPath = "data/source/x-part-previews.mjs";
const contextKey = entry => `${entry.beyId}::${entry.partId}`;
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const derived = new Map(manifest.derivations.map(entry => [contextKey(entry), entry]));
const current = new Map(xPartPreviewMappings.map(entry => [contextKey(entry), entry]));

assert.equal(derived.size, manifest.derivations.length, "duplicate material preview context");
for (const [key, entry] of derived) {
  const preview = current.get(key);
  assert.equal(preview?.image, entry.outputImage, `${key}: preview path changed`);
  const expectedKind = entry.sourceKind === "official-direct" ? "official-direct" : "official-color-derived";
  assert.equal(preview.sourceKind, expectedKind, `${key}: preview source kind changed`);
  assert.equal(preview.targetAssetId, entry.targetAssetId, `${key}: edition or part source changed`);
  const output = await readFile(entry.outputImage);
  assert.equal(createHash("sha256").update(output).digest("hex"), entry.outputSha256, `${key}: output hash changed`);
}

const mappings = xPartPreviewMappings.map(entry => {
  const source = derived.get(contextKey(entry));
  if (source?.sourceKind !== "material-derived") return entry;
  return {
    ...entry,
    colorEvidence: source.targetUrl,
    colorEvidenceSha256: source.targetSha256,
    materialMask: source.materialMask,
    materialMaskSha256: source.materialMaskSha256,
    outputSha256: source.outputSha256
  };
});
const moduleSource = await readFile(outputPath, "utf8");
const mappingStart = "const xPartPreviewMappings = ";
const unavailableStart = moduleSource.indexOf("\nconst xPartPreviewUnavailable = ");
assert.ok(moduleSource.startsWith(mappingStart) && unavailableStart > 0, "unexpected preview registry format");
await writeFile(outputPath, `${mappingStart}${JSON.stringify(mappings, null, 2)};\n${moduleSource.slice(unavailableStart)}`);
console.log(`Registered ${manifest.totals.materialDerived} color previews with their original geometry`);
