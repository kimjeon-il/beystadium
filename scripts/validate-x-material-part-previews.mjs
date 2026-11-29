import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

const MANIFEST_PATH = path.resolve("data/source/x-part-preview-color-derivations.json");

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function webpInfo(bytes) {
  assert.equal(bytes.subarray(0, 4).toString("ascii"), "RIFF", "missing RIFF header");
  assert.equal(bytes.subarray(8, 12).toString("ascii"), "WEBP", "missing WEBP header");
  let offset = 12;
  let width = 0;
  let height = 0;
  let hasAlpha = false;
  while (offset + 8 <= bytes.length) {
    const type = bytes.subarray(offset, offset + 4).toString("ascii");
    const size = bytes.readUInt32LE(offset + 4);
    const dataOffset = offset + 8;
    if (type === "VP8X" && size >= 10) {
      hasAlpha ||= Boolean(bytes[dataOffset] & 0x10);
      width = 1 + bytes.readUIntLE(dataOffset + 4, 3);
      height = 1 + bytes.readUIntLE(dataOffset + 7, 3);
    } else if (type === "VP8L" && size >= 5) {
      assert.equal(bytes[dataOffset], 0x2f, "invalid VP8L signature");
      const bits = bytes.readUInt32LE(dataOffset + 1);
      width = 1 + (bits & 0x3fff);
      height = 1 + ((bits >>> 14) & 0x3fff);
      hasAlpha ||= Boolean(bits & 0x10000000);
    }
    offset = dataOffset + size + (size % 2);
  }
  return { width, height, hasAlpha };
}

function pngInfo(bytes) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(bytes.subarray(0, 8).equals(signature), "invalid PNG signature");
  assert.equal(bytes.subarray(12, 16).toString("ascii"), "IHDR", "missing PNG IHDR");
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    bitDepth: bytes[24],
    colorType: bytes[25]
  };
}

const report = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
assert.ok(report.version?.trim(), "material preview report needs a version");
assert.deepEqual(
  {
    generated: report.totals.generated,
    unavailable: report.totals.unavailable,
    uniqueMaterialMasks: report.totals.uniqueMaterialMasks,
    officialDirect: report.totals.officialDirect,
    materialDerived: report.totals.materialDerived
  },
  {
    generated: report.derivations.length,
    unavailable: report.unavailable.length,
    uniqueMaterialMasks: new Set(report.derivations.map(entry => entry.materialMask)).size,
    officialDirect: report.derivations.filter(entry => entry.sourceKind === "official-direct").length,
    materialDerived: report.derivations.filter(entry => entry.sourceKind === "material-derived").length
  }
);

const contexts = new Set();
const masks = new Map();
for (const record of report.derivations) {
  const context = `${record.beyId}\0${record.partId}`;
  assert.ok(!contexts.has(context), `duplicate derivation context: ${context}`);
  contexts.add(context);

  const sourceBytes = await readFile(path.resolve(record.shapeImage));
  const outputBytes = await readFile(path.resolve(record.outputImage));
  const maskBytes = await readFile(path.resolve(record.materialMask));
  assert.equal(sha256(sourceBytes), record.shapeImageSha256, `${context}: source pixels changed`);
  assert.equal(sha256(outputBytes), record.outputSha256, `${context}: output hash changed`);
  assert.equal(sha256(maskBytes), record.materialMaskSha256, `${context}: mask hash changed`);

  const sourceInfo = webpInfo(sourceBytes);
  const outputInfo = webpInfo(outputBytes);
  assert.deepEqual(
    { width: sourceInfo.width, height: sourceInfo.height },
    { width: 448, height: 448 },
    `${context}: invalid source canvas`
  );
  assert.deepEqual(
    { width: outputInfo.width, height: outputInfo.height },
    { width: 448, height: 448 },
    `${context}: invalid output canvas`
  );
  assert.ok(sourceInfo.hasAlpha && outputInfo.hasAlpha, `${context}: alpha channel missing`);

  const maskInfo = pngInfo(maskBytes);
  assert.deepEqual(
    maskInfo,
    { width: 448, height: 448, bitDepth: 8, colorType: 0 },
    `${context}: invalid material mask`
  );
  masks.set(record.materialMask, record.materialMaskSha256);

  if (record.sourceKind === "material-derived") {
    const [, edition] = /^SR-PRD-(\d+-\d+)$/.exec(record.seriesAssetId) || [];
    assert.ok(edition && record.targetAssetId.endsWith(`-PRD-${edition}`), `${context}: reference edition changed`);
    const sourceUrl = new URL(record.targetUrl);
    const allowedPaths = ["app", "site"].map(size => `/images/${size}/${record.targetCategory}/${record.targetAssetId}.png`);
    assert.equal(sourceUrl.origin, "https://beyblade.phstudy.org", `${context}: unexpected color reference origin`);
    assert.ok(allowedPaths.includes(sourceUrl.pathname), `${context}: unexpected color reference path`);
    assert.match(record.targetSha256, /^[0-9a-f]{64}$/);
    assert.ok(Array.isArray(record.targetSize) && record.targetSize.length === 2
      && record.targetSize.every(size => Number.isInteger(size) && size >= 128), `${context}: invalid reference size`);
    for (const [label, color] of Object.entries(record.reviewedColors || {})) {
      assert.match(label, /^[1-5]$/);
      assert.match(color, /^#[0-9a-f]{6}$/i);
    }
    for (const [label, floor] of Object.entries(record.reviewedShadows || {})) {
      assert.ok(record.reviewedColors?.[label] && Number.isFinite(floor) && floor >= 0 && floor <= 100);
    }
    for (const [label, strength] of Object.entries(record.reviewedToneStrengths || {})) {
      assert.ok(record.reviewedColors?.[label] && Number.isFinite(strength) && strength > 0 && strength <= 1);
    }
    assert.equal(record.alphaPreserved, true, `${context}: alpha preservation flag missing`);
    assert.equal(
      record.outsideMaskRgbPreserved,
      true,
      `${context}: outside-mask preservation flag missing`
    );
  } else {
    assert.equal(record.sourceKind, "official-direct", `${context}: unknown source kind`);
  }
}

assert.ok(contexts.size > 0, "material derivations must not be empty");
assert.equal(contexts.size, report.totals.generated);
assert.equal(masks.size, report.totals.uniqueMaterialMasks);
const unavailableContexts = report.unavailable.map(entry => `${entry.beyId}\0${entry.partId}`);
assert.equal(new Set(unavailableContexts).size, unavailableContexts.length, "duplicate unavailable contexts");
assert.ok(unavailableContexts.every(key => !contexts.has(key)), "derived/unavailable contexts overlap");
assert.ok(report.unavailable.every(entry => entry.reason?.trim()), "unavailable material previews need reasons");
console.log(
  `X material previews: ${contexts.size} generated, ${masks.size} masks, ` +
    `${report.unavailable.length} unresolved candidates`
);
