import assert from "node:assert/strict";
import test from "node:test";

import { beyItems, partItems } from "../data/source/catalog.mjs";
import { productItems } from "../data/source/products.mjs";
import { toolsItems } from "../data/source/secondary.mjs";
import { xSetProductCompositions } from "../data/source/x-set-products.mjs";
import { xProductBaseNo, xProductBeyNumberIssues } from "../scripts/x-product-number.mjs";

const productsById = new Map(productItems.map(product => [product.id, product]));
const allTargetIds = new Set([...beyItems, ...partItems, ...toolsItems].map(item => item.id));

test("27 requested X products expose the exact regional compositions", () => {
  assert.equal(Object.keys(xSetProductCompositions).length, 27);

  for (const [productId, regionalCompositions] of Object.entries(xSetProductCompositions)) {
    const product = productsById.get(productId);
    assert.ok(product, `Missing ${productId}`);
    for (const [region, expected] of Object.entries(regionalCompositions)) {
      assert.deepEqual(product.releases[region].composition, expected, `${productId} ${region}`);
      for (const entry of expected) assert.ok(allTargetIds.has(entry.target), `${productId} -> ${entry.target}`);
    }
  }
});

test("set quantities and mixed Bey-part compositions stay exact", () => {
  const ux21 = productsById.get("PRODUCT-X-UX-21");
  assert.deepEqual(ux21.releases.kr.composition.map(entry => entry.target), [
    "BEY-X-UX-21-HELLS-NETHER-Z",
    "BEY-X-UX-21-SILVER-WOLF-9-70R",
    "BEY-X-UX-21-WYVERN-HOVER-8-80B"
  ]);
  assert.deepEqual(ux21.releases.jp.composition.map(entry => entry.target), [
    "BEY-X-UX-21-HELLS-NETHER-Z",
    "BEY-X-UX-21-SILVER-WOLF-9-70R",
    "BEY-X-UX-21-WYVERN-HOVER-8-80B"
  ]);

  const bx53 = productsById.get("PRODUCT-X-BX-53");
  assert.deepEqual(bx53.releases.kr.composition.map(entry => entry.target), [
    "BEY-X-BX-53-AERO-PEGASUS-3-70A",
    "BEY-X-BX-53-WIZARD-ARROW-VERSION-2-0-4-80B",
    "BEY-X-BX-53-KNIGHT-SHIELD-VERSION-2-0-3-80N",
    "TOOLS-X-WINDER-LAUNCHER",
    "TOOLS-X-STRING-LAUNCHER",
    "TOOLS-X-XTREME-STADIUM"
  ]);
  assert.deepEqual(bx53.releases.jp.composition.map(entry => entry.target), [
    "BEY-X-BX-53-AERO-PEGASUS-3-70A",
    "BEY-X-BX-53-WIZARD-ARROW-VERSION-2-0-4-80B",
    "BEY-X-BX-53-KNIGHT-SHIELD-VERSION-2-0-3-80N",
    "TOOLS-X-WINDER-LAUNCHER",
    "TOOLS-X-STRING-LAUNCHER",
    "TOOLS-X-XTREME-STADIUM"
  ]);

  const cx20 = productsById.get("PRODUCT-X-CX-20");
  assert.deepEqual(cx20.releases.jp.composition.map(entry => entry.target), [
    "BEY-X-CX-20-PHOENIX-FORCE-WH-M-65MT",
    "PART-X-BLADE-SHARK-SCALE",
    "PART-X-BLADE-WIZARD-ROD",
    "PART-X-BLADE-HELLS-SCYTHE-VERSION-2-0",
    "PART-X-RATCHET-1-70",
    "PART-X-RATCHET-8-80",
    "PART-X-BIT-UF",
    "PART-X-BIT-K",
    "PART-X-BIT-LR",
    "PART-X-BIT-LO",
    "PART-X-BIT-HN"
  ]);

  const ux10 = productsById.get("PRODUCT-X-UX-10");
  assert.deepEqual(ux10.releases.kr.composition.map(entry => entry.target), [
    "BEY-X-UX-10-KNIGHT-MAIL-3-85BS",
    "PART-X-BLADE-PTERA-SWING",
    "PART-X-BLADE-HELLS-HAMMER",
    "PART-X-BLADE-TYRANNO-BEAT",
    "PART-X-RATCHET-1-60",
    "PART-X-RATCHET-7-70",
    "PART-X-BIT-B",
    "PART-X-BIT-MN",
    "PART-X-BIT-P",
    "PART-X-BIT-RA",
    "PART-X-BIT-R"
  ]);

  const anniversary = productsById.get("PRODUCT-X-BX-00-BEYBLADE-25TH-ANNIVERSARY-SET");
  assert.deepEqual(anniversary.releases.jp.composition.map(entry => [entry.target, entry.quantity]), [
    ["BEY-X-BX-00-DRAGOON-STORM-4-60RA", "1개"],
    ["BEY-X-BX-00-STORM-PEGASIS-3-70RA", "1개"],
    ["BEY-X-BX-00-VICTORY-VALKYRIE-2-60RA", "1개"],
    ["BEY-X-BX-00-DRAN-SWORD-3-60F", "1개"],
    ["TOOLS-X-WINDER-LAUNCHER", "1개"],
    ["TOOLS-X-WINDER-LAUNCHER-L", "1개"],
    ["TOOLS-X-STRING-LAUNCHER", "2개"]
  ]);

  for (const productId of [
    "PRODUCT-X-BX-00-IRON-MAN-4-80B-THANOS-4-60P",
    "PRODUCT-X-BX-00-SPIDER-MAN-3-60F-VENOM-3-80N",
    "PRODUCT-X-BX-00-LUKE-SKYWALKER-4-80B-DARTH-VADER-4-60P",
    "PRODUCT-X-BX-00-MANDALORIAN-3-60F-MOFF-GIDEON-3-80N",
    "PRODUCT-X-BX-00-OPTIMUS-PRIME-4-60P-MEGATRON-4-80B",
    "PRODUCT-X-BX-00-OPTIMUS-PRIMAL-3-60F-STARSCREAM-3-80N"
  ]) {
    assert.equal(productsById.get(productId).releases.jp.composition.at(-1).quantity, "2개");
  }
});

test("25th anniversary Dran Sword has a dedicated BX-00 Bey entry", () => {
  const dranSword = beyItems.find(item => item.id === "BEY-X-BX-00-DRAN-SWORD-3-60F");
  assert.deepEqual(dranSword, {
    id: "BEY-X-BX-00-DRAN-SWORD-3-60F",
    series: "x",
    type: "bey",
    name: "드랜소드 3-60F",
    jpName: "드란소드 3-60F",
    en: "Dran Sword 3-60F",
    productNo: "BX-00",
    battleType: "attack",
    spin: "right",
    desc: "",
    parts: ["PART-X-BLADE-DRAN-SWORD", "PART-X-RATCHET-3-60", "PART-X-BIT-F"],
    image: "assets/images/x/beys/bey-x-bx-00-dran-sword-3-60f/bey-x-bx-00-dran-sword-3-60f.webp",
    partPreviewImages: {
      "PART-X-BIT-F":
        "assets/images/x/beys/bey-x-bx-00-dran-sword-3-60f/parts/part-x-bit-f.webp",
      "PART-X-BLADE-DRAN-SWORD":
        "assets/images/x/beys/bey-x-bx-00-dran-sword-3-60f/parts/part-x-blade-dran-sword.webp",
      "PART-X-RATCHET-3-60":
        "assets/images/x/beys/bey-x-bx-00-dran-sword-3-60f/parts/part-x-ratchet-3-60.webp"
    }
  });

  const anniversary = productsById.get("PRODUCT-X-BX-00-BEYBLADE-25TH-ANNIVERSARY-SET");
  const beyTargets = anniversary.releases.jp.composition
    .map(entry => entry.target)
    .filter(target => target.startsWith("BEY-"));
  assert.equal(beyTargets.length, 4);
  assert.equal(beyTargets.every(target => target.startsWith("BEY-X-BX-00-")), true);
});

test("August 2026 limited Bey releases preserve official dates, prices, and dedicated identities", () => {
  const dran = productsById.get("PRODUCT-X-BX-00-DRAN-SWORD-3-60F-VERSION-2-0");
  assert.deepEqual(
    [dran.releases.jp.releaseDate, dran.releases.jp.price, dran.releases.jp.composition[0].target],
    ["2026-08-08", "1600", "BEY-X-BX-00-DRAN-SWORD-VERSION-2-0-3-60F"]
  );
  assert.deepEqual(partItems.find(item => item.id === "PART-X-BLADE-DRAN-SWORD-VERSION-2-0")?.stats, [60, 27, 23]);

  const glory = productsById.get("PRODUCT-X-UX-00-GLORY-VALKYRIE-LF-METAL-COAT-BLUE");
  assert.deepEqual(
    [glory.releases.jp.releaseDate, glory.releases.jp.price, ...glory.releases.jp.composition.map(entry => entry.target)],
    ["2026-08-29", "2800", "BEY-X-UX-00-GLORY-VALKYRIE-LF", "TOOLS-X-STRING-LAUNCHER"]
  );
});

test("X product compositions only reference Beys with the same base product number", () => {
  assert.equal(xProductBaseNo("BX-14-01"), "BX-14");
  assert.equal(xProductBaseNo("PRODUCT-X-BX-14-RANDOM-BOOSTER"), "BX-14");
  assert.deepEqual(xProductBeyNumberIssues(productItems, beyItems), []);
});

test("limited X Bey addresses use English names without regional sequence qualifiers", () => {
  const xBeys = beyItems.filter(item => item.series === "x");
  assert.equal(xBeys.some(item => /-(?:JP-\d+|ASIA)-/.test(item.id)), false);
  assert.equal(xBeys.filter(item => item.id === "BEY-X-BX-00-DRANZER-SPIRAL-3-80T").length, 1);
  assert.equal(xBeys.filter(item => item.id === "BEY-X-BX-00-COBALT-DRAKE-4-60F").length, 1);
  assert.equal(xBeys.filter(item => item.id === "BEY-X-UX-00-DRAN-BUSTER-1-60A").length, 1);
  assert.equal(xBeys.filter(item => item.id === "BEY-X-UX-00-AERO-PEGASUS-3-70A").length, 1);
  assert.ok(xBeys.some(item => item.id === "BEY-X-BX-00-IRON-MAN-4-80B"));
  assert.ok(xBeys.some(item => item.id === "BEY-X-BX-00-THE-MANDALORIAN-3-60F"));
  assert.ok(xBeys.some(item => item.id === "BEY-X-BX-00-T-REX-1-80GB"));
});

test("logger labels and Spider-Man correction are region-safe", () => {
  const logger = toolsItems.find(item => item.id === "TOOLS-X-BEY-BATTLE-LOGGER");
  assert.deepEqual([logger.name, logger.jpName, logger.en], ["베이 배틀 로거", "베이 배틀 패스", "Bey Battle Pass"]);

  const spider = productsById.get("PRODUCT-X-BX-00-SPIDER-MAN-3-60F-VENOM-3-80N");
  assert.equal(spider.addressSlug, "SPIDER-MAN-3-60F-VENOM-3-80N");
  assert.match(spider.releases.jp.name, /3-60F/);
  assert.equal(productItems.some(item => /SPIDER-MAN-3-30F/.test(item.id)), false);
});

test("Evangelion deck set reuses shared parts and exposes its storage box", () => {
  const product = productsById.get("PRODUCT-X-CX-00-EVANGELION-DECK-SET");
  assert.deepEqual(product.releases.kr, { status: "unreleased" });
  assert.deepEqual(product.releases.jp.composition, [
    { name: "에바 아크B 0-70E", quantity: "1개", target: "BEY-X-CX-00-EVA-ARC-B-0-70E" },
    { name: "에바 브레이브A 1-70V", quantity: "1개", target: "BEY-X-CX-00-EVA-BRAVE-A-1-70V" },
    { name: "에바 브러시T 2-70A", quantity: "1개", target: "BEY-X-CX-00-EVA-BRUSH-T-2-70A" },
    { name: "와인더런처", quantity: "2개", target: "TOOLS-X-WINDER-LAUNCHER" },
    { name: "베이블레이드 수납 박스", quantity: "1개", target: "TOOLS-X-BEYBLADE-STORAGE-BOX" }
  ]);

  const evaChip = partItems.find(item => item.id === "PART-X-BLADE-LOCK-CHIP-EVA");
  assert.deepEqual(evaChip && {
    name: evaChip.name,
    en: evaChip.en,
    spin: evaChip.spin,
    line: evaChip.xLine,
    role: evaChip.xBladeRole
  }, { name: "에바", en: "Eva", spin: "right", line: "custom", role: "lockChip" });

  const evaBeys = [
    ["BEY-X-CX-00-EVA-ARC-B-0-70E", "balance", ["PART-X-BLADE-MAIN-BLADE-ARC", "PART-X-BLADE-ASSIST-BLADE-BUMPER", "PART-X-RATCHET-0-70", "PART-X-BIT-E"]],
    ["BEY-X-CX-00-EVA-BRAVE-A-1-70V", "attack", ["PART-X-BLADE-MAIN-BLADE-BRAVE", "PART-X-BLADE-ASSIST-BLADE-ASSAULT", "PART-X-RATCHET-1-70", "PART-X-BIT-V"]],
    ["BEY-X-CX-00-EVA-BRUSH-T-2-70A", "attack", ["PART-X-BLADE-MAIN-BLADE-BRUSH", "PART-X-BLADE-ASSIST-BLADE-TURN", "PART-X-RATCHET-2-70", "PART-X-BIT-A"]]
  ];
  for (const [id, battleType, remainingParts] of evaBeys) {
    const bey = beyItems.find(item => item.id === id);
    assert.equal(bey.productNo, "CX-00");
    assert.equal(bey.battleType, battleType);
    assert.equal(bey.spin, "right");
    assert.deepEqual(bey.parts, ["PART-X-BLADE-LOCK-CHIP-EVA", ...remainingParts]);
  }

  const storageBox = toolsItems.find(item => item.id === "TOOLS-X-BEYBLADE-STORAGE-BOX");
  assert.deepEqual(storageBox, {
    id: "TOOLS-X-BEYBLADE-STORAGE-BOX",
    series: "x",
    name: "베이블레이드 수납 박스",
    en: "Beyblade Storage Box",
    category: "기타",
    desc: "",
    image: "assets/images/x/tools/tools-x-beyblade-storage-box.webp"
  });
});

test("Accel bits and UX-10 composition use the canonical Korean spelling", () => {
  const accel = partItems.find(item => item.id === "PART-X-BIT-A");
  const rubberAccel = partItems.find(item => item.id === "PART-X-BIT-RA");
  assert.deepEqual({ en: accel?.en, sub: accel?.sub }, { en: "Accel", sub: "액셀" });
  assert.deepEqual({ en: rubberAccel?.en, sub: rubberAccel?.sub }, { en: "Rubber Accel", sub: "러버 액셀" });

  const ux10 = productsById.get("PRODUCT-X-UX-10");
  for (const region of ["kr", "jp"]) {
    const entry = ux10.releases[region].composition.find(item => item.target === "PART-X-BIT-RA");
    assert.deepEqual(entry, { name: "러버 액셀", quantity: "1개", target: "PART-X-BIT-RA" });
  }
});
