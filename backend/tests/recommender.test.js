import { test } from "node:test";
import assert from "node:assert/strict";
import { recommendFromParts } from "../utils/recommender.js";
import { buildProfile } from "../utils/builderProfile.js";
import { seedCatalog as catalog } from "./fixtures/seedCatalog.js";

const recommend = (answers) => recommendFromParts(catalog, buildProfile(answers));
const tier = (result, name) => result.results.find((r) => r.tier === name);
const nameOf = (build, slot) => build.components[slot]?.product.name;

test("every recommended build is compatible and within its price limit", () => {
  const scenarios = [
    { usage: "gaming", games: ["cs2"], budget: 1000 },
    { usage: "gaming", games: ["cyberpunk"], resolution: "1440p", budget: 1500 },
    { usage: "creative", creative_type: ["video"], budget: 2000 },
    { usage: "work", work_type: ["office"], budget: 600 },
    { usage: "ai", model_size: "medium", budget: 2500 },
  ];

  for (const answers of scenarios) {
    const result = recommend(answers);
    assert.ok(result.results.length > 0, `no build for ${JSON.stringify(answers)}`);

    for (const build of result.results) {
      assert.equal(build.compatibility.overallCompatible, true);
      const limit = { budget: 0.85, best: 1, premium: 1.1, max: 1 }[build.tier] * answers.budget;
      assert.ok(build.totalPrice <= limit, `${build.tier} costs ${build.totalPrice} > ${limit}`);
    }
  }
});

test("tiers are really different: budget is cheaper, premium is stronger", () => {
  // A budget a bit short of the goal: there is something clearly stronger just above it
  const result = recommend({ usage: "gaming", games: ["cyberpunk"], resolution: "1440p", graphics: "ultra", budget: 600 });
  const budget = tier(result, "budget");
  const best = tier(result, "best");
  const premium = tier(result, "premium");

  assert.ok(budget.totalPrice <= best.totalPrice * 0.9);
  assert.ok(premium.score > best.score);
});

test("no premium tier when the needs are already met: more power would be wasted", () => {
  const result = recommend({ usage: "gaming", games: ["cs2"], budget: 1000 });
  assert.equal(tier(result, "premium"), undefined);
});

test("office PC without a GPU uses a CPU with integrated graphics", () => {
  const best = tier(recommend({ usage: "work", work_type: ["office"], budget: 600, budget_flex: "strict" }), "best");
  assert.equal(best.components.gpu, undefined);
  assert.equal(best.components.cpu.product.specs["Integrated Graphics"], "Yes");
});

test("NVIDIA is respected when required", () => {
  const result = recommend({ usage: "creative", creative_type: ["3d"], creative_apps: ["blender"], render_engine: "gpu", budget: 2500 });
  for (const build of result.results) {
    assert.equal(build.components.gpu.product.specs.Chipset, "NVIDIA");
  }
});

test("look preferences are relaxed with a note when nothing fits", () => {
  // No white compact (ITX-only) case exists in the catalog
  const result = recommend({ usage: "gaming", games: ["fortnite"], budget: 1600, size: "compact", color: "white" });
  assert.ok(result.results.length > 0);
  assert.ok(result.notes.some((n) => n.includes("color")));
});

// Owned parts are passed as products, like recommend() does after loading them
const find = (slot, name) => catalog[slot].find((p) => p.name === name);
const recommendOwning = (answers, owned) =>
  recommendFromParts(catalog, buildProfile({ ...answers, owned_parts: Object.fromEntries(Object.entries(owned).map(([s, p]) => [s, p.name])) }), owned);

test("owned parts stay in every build, cost nothing, and are checked for compatibility", () => {
  const gpu = find("gpu", "Sapphire Pulse Radeon RX 7800 XT 16GB");
  const pcCase = find("case", "Montech AIR 100 LITE"); // Micro-ATX / Mini-ITX only
  const result = recommendOwning({ usage: "gaming", games: ["cs2"], budget: 1000 }, { gpu, case: pcCase });

  assert.ok(result.results.length > 0);
  for (const build of result.results) {
    assert.equal(build.components.gpu.product.name, "Sapphire Pulse Radeon RX 7800 XT 16GB");
    assert.equal(build.components.gpu.owned, true);
    assert.equal(build.components.case.product.name, "Montech AIR 100 LITE");
    assert.equal(build.compatibility.overallCompatible, true);
    assert.notEqual(build.components.motherboard.product.specs["Form Factor"], "ATX");

    const bought = Object.values(build.components).filter((c) => !c.owned);
    const sum = bought.reduce((s, c) => s + c.product.price, 0);
    assert.equal(build.totalPrice, Math.round(sum * 100) / 100);
  }
});

test("an owned CPU decides the platform", () => {
  const cpu = find("cpu", "AMD Ryzen 5 5600"); // AM4, DDR4
  for (const build of recommendOwning({ usage: "gaming", games: ["cs2"], budget: 1000 }, { cpu }).results) {
    assert.equal(build.components.motherboard.product.specs.Socket, "AM4");
    assert.equal(build.components.ram.product.specs.Type, "DDR4");
  }
});

test("an owned part below the needs is kept, with a note", () => {
  const gpu = find("gpu", "Sapphire Pulse Radeon RX 7600 8GB"); // AMD, but AI needs NVIDIA
  const result = recommendOwning({ usage: "ai", model_size: "small", budget: 2500 }, { gpu });
  assert.ok(result.results.length > 0);
  assert.equal(tier(result, "best").components.gpu.product.name, "Sapphire Pulse Radeon RX 7600 8GB");
  assert.ok(result.notes.some((n) => n.includes("Your graphics card is below")));
});

test("owned parts answer: only builder slots and string ids are accepted", () => {
  assert.throws(() => buildProfile({ usage: "work", budget: 800, owned_parts: ["gpu"] }), /Invalid answer/);
  assert.throws(() => buildProfile({ usage: "work", budget: 800, owned_parts: { monitor: "x" } }), /Invalid answer/);
  assert.throws(() => buildProfile({ usage: "work", budget: 800, owned_parts: { gpu: { $ne: null } } }), /Invalid answer/);
  assert.deepEqual(buildProfile({ usage: "work", budget: 800, owned_parts: {} }).owned, {});
});

test("leftover upgrades stop at twice what the user needs", () => {
  for (const build of recommend({ usage: "gaming", games: ["cyberpunk"], resolution: "1440p", budget: 1500 }).results) {
    assert.ok(build.components.ram.product.specs.Capacity <= 32, `${nameOf(build, "ram")} is too much for gaming`);
  }
});

test("a budget too low explains the cheapest possible price", () => {
  const result = recommend({ usage: "ai", model_size: "large", budget: 1500 });
  assert.equal(result.results.length, 0);
  assert.match(result.missing[0], /cheapest build .* costs JOD \d+/);
});

test("impossible requirements explain which part is missing", () => {
  const result = recommendFromParts({ ...catalog, gpu: [] }, buildProfile({ usage: "gaming", budget: 2000 }));
  assert.ok(result.missing.some((m) => m.includes("graphics card")));
});
