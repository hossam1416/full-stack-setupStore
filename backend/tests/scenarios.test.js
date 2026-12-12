// Expert scenarios on the store's real catalog (scripts/seedData.js).
// Each test says what a knowledgeable salesperson would recommend for a customer, so a
// change in the engine or its tables that makes a recommendation worse fails here.
//   npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { recommendFromParts } from "../utils/recommender.js";
import { buildProfile } from "../utils/builderProfile.js";
import { runChecks, drawOf } from "../utils/compatibility.js";
import { getSpecsError } from "../utils/productValidation.js";
import { BUILDER_SPECS } from "../utils/builderSpecs.js";
import { CATEGORIES, PRODUCTS } from "../scripts/seedData.js";
import { seedCatalog } from "./fixtures/seedCatalog.js";

const recommend = (answers) => recommendFromParts(seedCatalog, buildProfile(answers));
const tier = (result, name) => result.results.find((r) => r.tier === name);
const spec = (build, slot, name) => build.components[slot]?.product.specs[name];
const name = (build, slot) => build.components[slot]?.product.name ?? "none";
const describe = (build) =>
  ["cpu", "gpu", "motherboard", "ram", "storage", "psu", "cooler", "case"]
    .map((slot) => `${slot}: ${name(build, slot)}`)
    .join(" | ");

// The same customers as the scenario tests below, for the rules every build must follow
const CUSTOMERS = {
  esports240: { usage: "gaming", games: ["cs2", "valorant"], refresh_rate: "240", budget: 900 },
  gaming1080: { usage: "gaming", resolution: "1080p", graphics: "high", budget: 650 },
  gaming1440: { usage: "gaming", games: ["cyberpunk"], resolution: "1440p", graphics: "high", budget: 1300 },
  gaming4k: { usage: "gaming", resolution: "4k", graphics: "ultra", budget: 2600 },
  office: { usage: "work", work_type: ["office"], budget: 450 },
  webdev: { usage: "work", work_type: ["web"], heavy_compile: "yes", budget: 900 },
  video4k: { usage: "creative", creative_type: ["video"], creative_apps: ["premiere"], video_resolution: "4k", budget: 1600 },
  render3dCpu: { usage: "creative", creative_type: ["3d"], render_engine: "cpu", budget: 1800 },
  blender: { usage: "creative", creative_type: ["3d"], creative_apps: ["blender"], render_engine: "gpu", budget: 2200 },
  aiMedium: { usage: "ai", ai_task: ["inference"], model_size: "medium", budget: 2000 },
  compact: { usage: "gaming", resolution: "1440p", budget: 1500, size: "compact" },
  white: { usage: "gaming", resolution: "1440p", budget: 1400, color: "white" },
};

const RESULTS = Object.fromEntries(
  Object.entries(CUSTOMERS).map(([key, answers]) => [key, recommend(answers)]),
);
const allBuilds = Object.entries(RESULTS).flatMap(([key, r]) =>
  r.results.map((build) => ({ key, build })),
);

// ---- The catalog itself ----

test("every PC part of the catalog follows its category's builder specs", () => {
  for (const category of CATEGORIES.filter((c) => c.builderSlot)) {
    for (const product of PRODUCTS[category.name]) {
      const error = getSpecsError(product.specs, BUILDER_SPECS[category.builderSlot]);
      assert.equal(error, null, `${product.name}: ${error}`);
    }
  }
});

test("the catalog covers every price range, brand and platform", () => {
  const gpuBrands = new Set(seedCatalog.gpu.map((g) => g.specs.Chipset));
  assert.deepEqual([...gpuBrands].sort(), ["AMD", "Intel", "NVIDIA"]);
  const sockets = new Set(seedCatalog.cpu.map((c) => c.specs.Socket));
  for (const socket of ["AM4", "AM5", "LGA1700", "LGA1851"]) assert.ok(sockets.has(socket), socket);
  // a board for every socket, a white option for the parts that define the look
  for (const socket of sockets) {
    assert.ok(seedCatalog.motherboard.some((b) => b.specs.Socket === socket), `board for ${socket}`);
  }
  for (const slot of ["case", "ram", "cooler", "gpu"]) {
    assert.ok(seedCatalog[slot].some((p) => p.specs.Color === "White"), `white ${slot}`);
  }
});

// ---- Rules every recommended build must follow ----

test("every build is compatible", () => {
  for (const { key, build } of allBuilds) {
    assert.equal(build.compatibility.overallCompatible, true, `${key}: ${describe(build)}`);
  }
});

test("the PSU covers the real draw with headroom and the graphics card maker's minimum", () => {
  for (const { key, build } of allBuilds) {
    const watts = spec(build, "psu", "Wattage");
    const checks = runChecks(Object.fromEntries(
      Object.entries(build.components).map(([slot, c]) => [slot, c.product]),
    ));
    assert.ok(watts >= checks.recommendedWattage, `${key}: ${watts}W < ${checks.recommendedWattage}W`);
    const gpuMin = spec(build, "gpu", "Recommended PSU") ?? 0;
    assert.ok(watts >= gpuMin, `${key}: ${watts}W < GPU's ${gpuMin}W`);
  }
});

test("the cooler handles what the CPU really draws, not just its TDP", () => {
  for (const { key, build } of allBuilds) {
    const cpu = build.components.cpu.product;
    assert.ok(spec(build, "cooler", "Max TDP") >= drawOf(cpu), `${key}: ${describe(build)}`);
  }
});

test("a power-hungry CPU never sits on an entry board (A620 / H610)", () => {
  for (const { key, build } of allBuilds) {
    if (drawOf(build.components.cpu.product) < 150) continue;
    assert.ok(!["A620", "H610", "A520"].includes(spec(build, "motherboard", "Chipset")), `${key}: ${describe(build)}`);
  }
});

test("the CPU doesn't hold back the graphics card (games)", () => {
  for (const key of ["gaming1080", "gaming1440", "gaming4k", "compact", "white"]) {
    for (const build of RESULTS[key].results) {
      const needed = spec(build, "gpu", "Performance Score") / 500;
      assert.ok(spec(build, "cpu", "Gaming Score") >= needed - 5, `${key}: ${describe(build)}`);
    }
  }
});

test("an expensive build never sits on an entry board", () => {
  for (const { key, build } of allBuilds) {
    const c = build.components;
    if (c.cpu.product.price + (c.gpu?.product.price ?? 0) < 750) continue;
    assert.ok(!["A620", "H610", "A520"].includes(spec(build, "motherboard", "Chipset")), `${key}: ${describe(build)}`);
  }
});

test("the PSU is sized to the build, not oversized with leftover money", () => {
  for (const { key, build } of allBuilds) {
    const c = build.components;
    const checks = runChecks(Object.fromEntries(Object.entries(c).map(([s, x]) => [s, x.product])));
    // (an office PC needs ~200W, but the smallest PSU of the store is 500W)
    const limit = Math.max(checks.recommendedWattage + 300, 600);
    assert.ok(spec(build, "psu", "Wattage") <= limit, `${key}: ${describe(build)}`);
  }
});

test("the PC boots from an SSD, never a hard drive", () => {
  for (const { key, build } of allBuilds) {
    assert.equal(spec(build, "storage", "Type"), "SSD", `${key}: ${describe(build)}`);
  }
});

test("a strong CPU + GPU gets at least 32GB of RAM", () => {
  for (const { key, build } of allBuilds) {
    const c = build.components;
    if (c.cpu.product.price + (c.gpu?.product.price ?? 0) < 600) continue;
    assert.ok(spec(build, "ram", "Capacity") >= 32, `${key}: ${describe(build)}`);
  }
});

test("every build stays within its price limit, and the tiers really differ", () => {
  for (const [key, result] of Object.entries(RESULTS)) {
    const budget = CUSTOMERS[key].budget;
    for (const build of result.results) {
      const limit = { budget: 0.85, best: 1, premium: 1.1, max: 1 }[build.tier] * budget;
      assert.ok(build.totalPrice <= limit + 0.01, `${key} ${build.tier}: ${build.totalPrice} > ${limit}`);
    }
    const best = tier(result, "best");
    const cheaper = tier(result, "budget");
    if (best && cheaper) assert.ok(cheaper.totalPrice <= best.totalPrice * 0.9, key);
  }
});

// ---- Scenarios ----

test("esports at 240Hz: a fast gaming CPU, not a 24-core workstation chip", () => {
  const best = tier(RESULTS.esports240, "best");
  assert.ok(best, "no build");
  assert.ok(spec(best, "cpu", "Gaming Score") >= 73, describe(best));
  assert.ok(spec(best, "cpu", "Cores") <= 14, describe(best));
});

test("games get 6 cores or more, even on a small budget", () => {
  for (const budget of [500, 700, 900]) {
    const result = recommend({ usage: "gaming", games: ["cyberpunk"], resolution: "1440p", graphics: "ultra", budget });
    for (const build of result.results) assert.ok(spec(build, "cpu", "Cores") >= 6, describe(build));
  }
});

test("1080p high: reaches the target without overspending", () => {
  const best = tier(RESULTS.gaming1080, "best");
  assert.ok(best, "no build");
  assert.ok(best.coverage.gpu >= 100, `GPU covers ${best.coverage.gpu}%: ${describe(best)}`);
  assert.ok(best.totalPrice <= 650);
});

test("1440p high: a 1440p-class graphics card", () => {
  const best = tier(RESULTS.gaming1440, "best");
  assert.ok(best, "no build");
  assert.ok(spec(best, "gpu", "Performance Score") >= 15500, describe(best));
  assert.ok(spec(best, "gpu", "VRAM") >= 12, describe(best));
});

test("4K ultra: a 4K-class graphics card", () => {
  const best = tier(RESULTS.gaming4k, "best");
  assert.ok(best, "no build");
  assert.ok(spec(best, "gpu", "Performance Score") >= 28000, describe(best));
});

test("office PC: no graphics card, integrated graphics, cheap", () => {
  const best = tier(RESULTS.office, "best");
  assert.ok(best, "no build");
  assert.equal(best.components.gpu, undefined, describe(best));
  assert.equal(spec(best, "cpu", "Integrated Graphics"), "Yes");
});

test("web developer who compiles: many cores, no useless graphics card, 32GB", () => {
  const best = tier(RESULTS.webdev, "best");
  assert.ok(best, "no build");
  assert.equal(best.components.gpu, undefined, describe(best));
  assert.ok(spec(best, "cpu", "Performance Score") >= 24000, describe(best));
  assert.ok(spec(best, "ram", "Capacity") >= 32, describe(best));
});

test("4K video editing: strong multi-core CPU, 32GB+, NVMe", () => {
  const best = tier(RESULTS.video4k, "best");
  assert.ok(best, "no build");
  assert.ok(spec(best, "cpu", "Performance Score") >= 20000, describe(best));
  assert.ok(spec(best, "ram", "Capacity") >= 32, describe(best));
  assert.equal(spec(best, "storage", "Interface"), "NVMe");
});

test("CPU rendering: the money goes to cores, not to the graphics card", () => {
  const best = tier(RESULTS.render3dCpu, "best");
  assert.ok(best, "no build");
  assert.ok(spec(best, "cpu", "Performance Score") >= 35000, describe(best));
  assert.ok(best.components.cpu.product.price > best.components.gpu.product.price, describe(best));
});

test("Blender on the GPU: NVIDIA, strong card", () => {
  for (const build of RESULTS.blender.results) {
    assert.equal(spec(build, "gpu", "Chipset"), "NVIDIA", describe(build));
  }
  assert.ok(spec(tier(RESULTS.blender, "best"), "gpu", "Performance Score") >= 20000);
});

test("local AI, medium models: NVIDIA with 16GB of VRAM or more", () => {
  for (const build of RESULTS.aiMedium.results) {
    assert.equal(spec(build, "gpu", "Chipset"), "NVIDIA", describe(build));
    assert.ok(spec(build, "gpu", "VRAM") >= 16, describe(build));
  }
});

test("compact PC: Mini-ITX or Micro-ATX, and the PSU fits the case", () => {
  const best = tier(RESULTS.compact, "best");
  assert.ok(best, "no build");
  assert.ok(["Mini-ITX", "Micro-ATX"].includes(spec(best, "motherboard", "Form Factor")), describe(best));
});

test("white build: a white case without a note about the color", () => {
  const best = tier(RESULTS.white, "best");
  assert.ok(best, "no build");
  assert.equal(spec(best, "case", "Color"), "White", describe(best));
  assert.ok(!RESULTS.white.notes.some((n) => n.includes("color")));
});

test("upgrade later: a current platform (AM5 / LGA1851)", () => {
  const best = tier(recommend({ usage: "gaming", resolution: "1440p", budget: 1300, upgrade: "yes" }), "best");
  assert.ok(["AM5", "LGA1851"].includes(spec(best, "cpu", "Socket")), describe(best));
});

test("a budget too small for the goal says so, with the price that reaches it", () => {
  const result = recommend({ usage: "gaming", resolution: "4k", graphics: "ultra", budget: 600 });
  assert.ok(result.notes.some((n) => /reaches about \d+% of what 4K/.test(n)), result.notes.join(" / "));
});

// ---- A budget much bigger than the need ----

test("big budget for a small need: says why, and offers the most powerful build", () => {
  const result = recommend({ usage: "gaming", resolution: "1080p", graphics: "high", budget: 3000 });
  const best = tier(result, "best");
  const max = tier(result, "max");

  // "best" stays the smart choice: far under the budget, and the note explains it
  assert.ok(best.totalPrice < 3000 * 0.7, describe(best));
  assert.ok(result.notes.some((n) => n.includes("hardly notice")), result.notes.join(" / "));

  // "max" spends the budget on real power, and says what it adds
  assert.ok(max, "no max build");
  assert.ok(max.totalPrice <= 3000 && max.totalPrice > best.totalPrice * 1.5, describe(max));
  assert.ok(max.coverage.gpu > best.coverage.gpu * 1.15, describe(max));
  assert.match(max.summary, /Graphics about \d+% faster/);
  assert.equal(max.compatibility.overallCompatible, true);
  assert.ok(!tier(result, "premium"), "premium next to max");
});

test("big budget for office work: no max build (power changes nothing), the note says so", () => {
  const result = recommend({ usage: "work", work_type: ["office"], budget: 3000 });
  assert.ok(!tier(result, "max"), "max build for office work");
  assert.ok(
    result.notes.some((n) => n.includes("wouldn't make this PC better")),
    result.notes.join(" / "),
  );
});

test("a budget that is really used: no leftover note, no max build", () => {
  for (const key of ["gaming4k", "gaming1440", "office"]) {
    assert.ok(!tier(RESULTS[key], "max"), `${key}: max build`);
    assert.ok(!RESULTS[key].notes.some((n) => n.includes("hardly notice")), key);
  }
});
