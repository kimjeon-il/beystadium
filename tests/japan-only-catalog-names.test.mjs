import assert from "node:assert/strict";
import test from "node:test";
import { beyItems, partItems } from "../data/source/catalog.mjs";
import { productItems } from "../data/source/products.mjs";
import { resolveProductComposition, resolveProductDisplayName, resolveProductRelease } from "../src/product-relations-core.js";

const localizedVariants = [
  ["UX-00-WARRIOR-SABER-2-70L", "UX-09-WARRIOR-SABER-2-70L", "사무라이세이버 2-70L"],
  ["BX-00-PHOENIX-SOAR-9-60GF", "BX-23-PHOENIX-SOAR-9-60GF", "피닉스윙 9-60GF"],
  ["CX-00-DRAN-BRAVE-S-6-60V", "CX-01-DRAN-BRAVE-S-6-60V", "드란 브레이브S 6-60V"]
];
const bey = suffix => beyItems.find(item => item.id === `BEY-X-${suffix}`);

for (const [variantId, koreanId, japaneseName] of localizedVariants) {
  test(`Japan-only catalog: ${variantId} uses the existing Korean combo name and preserves its Japanese release`, () => {
    const variant = bey(variantId);
    const korean = bey(koreanId);
    assert.deepEqual(variant.parts, korean.parts);
    assert.equal(variant.name, korean.name);
    assert.equal(variant.jpName, japaneseName);
    const products = productItems.filter(item => (item.releases?.jp?.composition || []).some(part => part.target === variant.id));
    assert.equal(products.length, 1);
    const [product] = products;
    assert.equal(resolveProductRelease(product, "kr").status, "unreleased");
    assert.equal(resolveProductDisplayName(product, "jp"), product.releases.jp.name);
    assert.equal(resolveProductComposition(product, "jp").find(part => part.target === variant.id).name, japaneseName);
  });
}

test("A shared Korean blade does not rename a Japan-only combo", () => {
  const variant = bey("BX-00-HELLS-SCYTHE-3-80F");
  const blade = partItems.find(item => item.id === variant.parts[0]);
  assert.equal(variant.name, "헬즈사이즈 3-80F");
  assert.equal(blade.name, "헬즈사이드");
});
