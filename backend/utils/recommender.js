// PC recommendation engine.
//
//   profile (from builderProfile.js)  ->  up to 3 builds: budget / best / premium
//
// Steps:
//   1. Load every in-stock part of every builder slot.
//   2. Technical filters (VRAM, cores, RAM size, NVIDIA...): never relaxed.
//   3. Look filters (color, RGB, brands): relaxed one by one if nothing fits.
//   4. Try every CPU x GPU pair, build the cheapest compatible platform around it
//      (motherboard, RAM, storage, cooler, case, PSU) and score it.
//   5. Per tier: the best score within the tier's price limit, then spend the
//      leftover on upgrades (RAM, storage, PSU).
//
// Parts the user already owns (real products from the store) become the only choice
// of their slot, at price 0: every compatibility rule applies to them as usual.

import { loadAllParts, loadSelectedParts } from "./builderParts.js";
import { BUILDER_SLOTS } from "./builderSlots.js";
import { getSpec, getNumber, getList, runChecks } from "./compatibility.js";
import { scoreProducts } from "./performance.js";

// A GPU this many points stronger than the CPU gets held back by it
const BOTTLENECK_GAP = 40;
// Builds within this many points count as equal: the cheaper one wins
const SCORE_TOLERANCE = 2;
// Extra cooling headroom when the user wants a quiet PC
const QUIET_TDP_HEADROOM = 1.3;

// Look requirements are relaxed in this order when no build fits
const RELAX_ORDER = ["color", "rgb", "cpuBrand", "gpuBrand"];
const RELAX_NOTES = {
  color: "No case in your color fits this build, so we ignored the color",
  rgb: "No case matching your RGB choice fits this build, so we ignored it",
  cpuBrand: "No CPU of your preferred brand fits this build, so we chose another brand",
  gpuBrand: "No graphics card of your preferred brand fits this build, so we chose another brand",
};

const EFFICIENCY_RANK = {
  "80+ white": 1,
  "80+ bronze": 2,
  "80+ gold": 3,
  "80+ platinum": 4,
  "80+ titanium": 5,
};

const norm = (value) => String(value ?? "").trim().toLowerCase();
const num = (product, name) => getNumber(product, name) ?? 0;
const idOf = (product) => product._id.toString();

// NVIDIA / AMD / Intel, from the Chipset spec or, as a fallback, from the name
const gpuChipset = (gpu) => {
  const chipset = norm(getSpec(gpu, "Chipset"));
  if (chipset) return chipset;

  const name = norm(gpu.name);
  if (/rtx|gtx|geforce/.test(name)) return "nvidia";
  if (/radeon|\brx\s?\d/.test(name)) return "amd";
  if (/\barc\b/.test(name)) return "intel";
  return "";
};

// ---- Filters ----

// Hard requirements. A part that fails them is never recommended.
const technicalFilter = (parts, profile, scores) => {
  const { min, require: req } = profile;

  return {
    cpu: parts.cpu.filter(
      (p) => scores.cpu.has(idOf(p)) && num(p, "Cores") >= (min.cores ?? 0),
    ),
    gpu: parts.gpu.filter(
      (p) =>
        scores.gpu.has(idOf(p)) &&
        scores.gpu.get(idOf(p)).score >= (min.gpuScore ?? 0) &&
        num(p, "VRAM") >= (min.vramGB ?? 0) &&
        num(p, "Display Outputs") >= (min.displayOutputs ?? 0) &&
        (!req.nvidia || gpuChipset(p) === "nvidia"),
    ),
    motherboard: parts.motherboard.filter(
      (p) =>
        (!req.wifi || norm(getSpec(p, "WiFi")) === "yes") &&
        (!req.compact ||
          ["mini-itx", "micro-atx"].includes(norm(getSpec(p, "Form Factor")))),
    ),
    ram: parts.ram.filter((p) => num(p, "Capacity") >= (min.ramGB ?? 0)),
    storage: parts.storage.filter(
      (p) => num(p, "Capacity") >= (min.storageGB ?? 0),
    ),
    // A compact case is one that cannot take a full-size (ATX) motherboard
    case: parts.case.filter(
      (p) =>
        !req.compact ||
        !getList(p, "Supported Form Factors").some((f) => f === "atx" || f === "e-atx"),
    ),
    cooler: parts.cooler,
    psu: parts.psu,
  };
};

// Soft requirements, relaxed when nothing fits. Color and RGB apply to the case,
// the part that defines how the PC looks.
const lookFilter = (pool, looks) => ({
  ...pool,
  cpu: looks.cpuBrand
    ? pool.cpu.filter((p) => norm(p.brand).includes(looks.cpuBrand))
    : pool.cpu,
  gpu: looks.gpuBrand
    ? pool.gpu.filter((p) => gpuChipset(p) === looks.gpuBrand)
    : pool.gpu,
  case: pool.case.filter(
    (p) =>
      (!looks.color || norm(getSpec(p, "Color")) === looks.color) &&
      (looks.rgb === undefined || norm(getSpec(p, "RGB")) === (looks.rgb ? "yes" : "no")),
  ),
});

// Explains why a slot has no candidate at all
const missingReasons = (pool, profile) => {
  const { min, require: req } = profile;
  const reasons = [];

  const needed = BUILDER_SLOTS.filter((slot) => !(slot === "gpu" && !req.gpu));

  for (const slot of needed) {
    if (pool[slot].length) continue;

    if (slot === "cpu") {
      reasons.push(`No CPU in stock with at least ${min.cores ?? 0} cores and a performance score`);
    } else if (slot === "gpu") {
      const needs = [
        min.vramGB && `${min.vramGB}GB VRAM`,
        req.nvidia && "NVIDIA",
        min.displayOutputs && `${min.displayOutputs} display outputs`,
      ].filter(Boolean);
      reasons.push(`No graphics card in stock matches your needs${needs.length ? ` (${needs.join(", ")})` : ""}`);
    } else if (slot === "ram") {
      reasons.push(`No RAM kit in stock with at least ${min.ramGB}GB`);
    } else if (slot === "storage") {
      reasons.push(`No storage in stock with at least ${min.storageGB}GB`);
    } else {
      reasons.push(`No ${slot} in stock matches your needs`);
    }
  }

  return reasons;
};

// ---- Building and scoring ----

// Each pick* function returns the cheapest part that fits, or undefined when nothing fits.
// Every list in the pool is sorted by price, so .find() returns the cheapest match.

// Coolers that support the CPU socket and can handle its heat
const pickCoolers = (cpu, pool, profile) => {
  const socket = norm(getSpec(cpu, "Socket"));
  const tdpNeeded =
    num(cpu, "Power Consumption") * (profile.prefer.quiet ? QUIET_TDP_HEADROOM : 1);

  const coolers = pool.cooler.filter(
    (c) => getList(c, "Socket Support").includes(socket) && num(c, "Max TDP") >= tdpNeeded,
  );

  // Quiet PC: quietest first (pickCoolerAndCase then takes the first one that fits)
  return profile.prefer.quiet
    ? [...coolers].sort(
        (a, b) => num(a, "Noise Level") - num(b, "Noise Level") || a.price - b.price,
      )
    : coolers;
};

// NVMe needs an M.2 slot on the board; NVMe is preferred when the profile asks for it
const pickStorage = (board, pool, profile) => {
  const hasM2 = num(board, "M2 Slots") >= 1;
  const isNvme = (s) => norm(getSpec(s, "Interface")) === "nvme";

  return (
    (profile.prefer.nvme && hasM2 && pool.storage.find(isNvme)) ||
    pool.storage.find((s) => hasM2 || !isNvme(s))
  );
};

// The case must fit the board, the GPU, and the cooler (air height or liquid radiator)
const pickCase = (board, gpu, cooler, pool) => {
  const formFactor = norm(getSpec(board, "Form Factor"));
  const gpuLength = gpu ? getNumber(gpu, "Length") : undefined;
  const coolerType = norm(getSpec(cooler, "Type"));
  const coolerHeight = coolerType === "air" ? getNumber(cooler, "Height") : undefined;
  const radiator = coolerType === "liquid" ? getNumber(cooler, "Radiator Size") : undefined;

  return pool.case.find(
    (c) =>
      getList(c, "Supported Form Factors").includes(formFactor) &&
      (gpuLength === undefined || num(c, "Max GPU Length") >= gpuLength) &&
      (coolerHeight === undefined || num(c, "Max Cooler Height") >= coolerHeight) &&
      (radiator === undefined || num(c, "Max Radiator Size") >= radiator),
  );
};

// Cooler and case are chosen together, because a tall cooler can rule out a cheap case
const pickCoolerAndCase = (board, gpu, coolers, pool, profile) => {
  let best;

  for (const cooler of coolers) {
    const pcCase = pickCase(board, gpu, cooler, pool);
    if (!pcCase) continue;

    const cost = cooler.price + pcCase.price;
    if (!best || cost < best.cost) best = { cooler, pcCase, cost };

    // Coolers are sorted quietest first: the first fit is the quietest
    if (profile.prefer.quiet) break;
  }

  return best;
};

// PSU sized from the real parts
const pickPsu = (parts, pool) => {
  const { recommendedWattage } = runChecks(parts);
  return pool.psu.find((p) => num(p, "Wattage") >= recommendedWattage);
};

// Cheapest compatible motherboard + RAM + storage + cooler + case + PSU for a CPU/GPU pair
const cheapestPlatform = (cpu, gpu, pool, profile) => {
  const socket = norm(getSpec(cpu, "Socket"));
  const coolers = pickCoolers(cpu, pool, profile);
  if (!coolers.length) return null;

  let best = null;

  for (const board of pool.motherboard) {
    if (norm(getSpec(board, "Socket")) !== socket) continue;

    const memoryType = norm(getSpec(board, "Memory Type"));
    const ram = pool.ram.find((r) => norm(getSpec(r, "Type")) === memoryType);
    if (!ram) continue;

    const storage = pickStorage(board, pool, profile);
    if (!storage) continue;

    const coolerAndCase = pickCoolerAndCase(board, gpu, coolers, pool, profile);
    if (!coolerAndCase) continue;

    const parts = {
      motherboard: board,
      ram,
      storage,
      cooler: coolerAndCase.cooler,
      case: coolerAndCase.pcCase,
    };

    const psu = pickPsu({ cpu, gpu, ...parts }, pool);
    if (!psu) continue;

    parts.psu = psu;
    const total = Object.values(parts).reduce((sum, p) => sum + p.price, 0);

    if (!best || total < best.total) best = { parts, total };
  }

  return best;
};

// CPU performance for this profile: single-core work leans on clock speed
const makeCpuScorer = (cpus, scores, focus) => {
  const maxClock = Math.max(...cpus.map((c) => num(c, "Boost Clock")), 1);

  return (cpu) => {
    // An owned CPU without enough specs has no score
    const overall = scores.cpu.get(idOf(cpu))?.score ?? 0;
    const clock = (num(cpu, "Boost Clock") / maxClock) * 100;

    if (focus === "single") return 0.6 * clock + 0.4 * overall;
    if (focus === "balanced") return 0.5 * clock + 0.5 * overall;
    return overall;
  };
};

// Every CPU x GPU pair with its cheapest platform and its score
const findCandidates = (pool, profile, scores) => {
  // null = no graphics card in the build: tried only when one is not required
  const gpuOptions = profile.require.gpu ? pool.gpu : [null, ...pool.gpu];

  const cpuScore = makeCpuScorer(pool.cpu, scores, profile.cpuFocus);
  const candidates = [];

  for (const cpu of pool.cpu) {
    for (const gpu of gpuOptions) {
      // No graphics card at all: the CPU must have integrated graphics
      if (!gpu && norm(getSpec(cpu, "Integrated Graphics")) !== "yes") continue;

      const platform = cheapestPlatform(cpu, gpu, pool, profile);
      if (!platform) continue;

      const cpuPerf = cpuScore(cpu);
      const gpuPerf = gpu ? (scores.gpu.get(idOf(gpu))?.score ?? 0) : 0;

      let score = profile.weights.cpu * cpuPerf + profile.weights.gpu * gpuPerf;

      if (gpu && gpuPerf - cpuPerf > BOTTLENECK_GAP) {
        score -= (gpuPerf - cpuPerf - BOTTLENECK_GAP) * 0.5;
      }

      candidates.push({
        parts: { cpu, gpu, ...platform.parts },
        total: cpu.price + (gpu?.price ?? 0) + platform.total,
        score: Math.round(score * 10) / 10,
      });
    }
  }

  return candidates;
};

// Best score within the limit; near-equal scores go to the cheaper build
const pickBest = (candidates, limit) => {
  const affordable = candidates.filter((c) => c.total <= limit);
  if (!affordable.length) return null;

  const topScore = Math.max(...affordable.map((c) => c.score));
  return affordable
    .filter((c) => c.score >= topScore - SCORE_TOLERANCE)
    .sort((a, b) => a.total - b.total)[0];
};

// Chooses the builds of each tier. "best" is chosen first, then the others are
// only kept when they are really different from it:
//   budget:  clearly cheaper (at most 90% of the best build's price)
//   premium: clearly stronger (more than SCORE_TOLERANCE points)
const pickTiers = (candidates, profile) => {
  const { budget: budgetRatio, best: bestRatio, premium: premiumRatio } = profile.tiers;
  const picks = [];

  const best = pickBest(candidates, profile.budget * bestRatio);

  if (best) {
    picks.push({ tier: "best", picked: best, limit: profile.budget * bestRatio });

    const budgetLimit = Math.min(profile.budget * budgetRatio, best.total * 0.9);
    const cheaper = pickBest(candidates, budgetLimit);
    if (cheaper) picks.unshift({ tier: "budget", picked: cheaper, limit: budgetLimit });
  }

  if (premiumRatio) {
    const premiumLimit = profile.budget * premiumRatio;
    const premium = pickBest(candidates, premiumLimit);

    if (premium && (!best || premium.score > best.score + SCORE_TOLERANCE)) {
      picks.push({ tier: "premium", picked: premium, limit: premiumLimit });
    }
  }

  return picks;
};

// Spends the money left under the limit on more RAM, more storage, a better PSU.
// Upgrades stop at twice what the user needs: 64GB of RAM does nothing for a gamer.
const upgrade = (picked, limit, pool, profile) => {
  const maxRam = Math.max((profile.min.ramGB ?? 16) * 2, 32);
  const maxStorage = Math.max((profile.min.storageGB ?? 1000) * 2, 2000);
  const build = { ...picked, parts: { ...picked.parts }, upgraded: new Set() };
  let left = limit - build.total;

  const swap = (slot, options) => {
    const current = build.parts[slot];
    // The user's own part stays: no point selling them a second one
    if (!current || current.owned) return;

    const choice = options.find((p) => {
      const diff = p.price - current.price;
      return diff > 0 && diff <= left;
    });
    if (!choice) return;

    left -= choice.price - current.price;
    build.total += choice.price - current.price;
    build.parts[slot] = choice;
    build.upgraded.add(slot);
  };

  const { ram, storage, psu, motherboard } = build.parts;

  if (ram) {
    swap(
      "ram",
      pool.ram
        .filter(
          (r) =>
            norm(getSpec(r, "Type")) === norm(getSpec(ram, "Type")) &&
            num(r, "Capacity") > num(ram, "Capacity") &&
            num(r, "Capacity") <= maxRam,
        )
        .sort((a, b) => num(b, "Capacity") - num(a, "Capacity") || a.price - b.price),
    );
  }

  if (storage) {
    const hasM2 = num(motherboard, "M2 Slots") >= 1;
    swap(
      "storage",
      pool.storage
        .filter(
          (s) =>
            num(s, "Capacity") > num(storage, "Capacity") &&
            num(s, "Capacity") <= maxStorage &&
            (hasM2 || norm(getSpec(s, "Interface")) !== "nvme"),
        )
        .sort((a, b) => num(b, "Capacity") - num(a, "Capacity") || a.price - b.price),
    );
  }

  if (psu) {
    const rank = (p) => EFFICIENCY_RANK[norm(getSpec(p, "Efficiency"))] ?? 0;
    swap(
      "psu",
      pool.psu
        .filter((p) => rank(p) > rank(psu) && num(p, "Wattage") >= num(psu, "Wattage"))
        .sort((a, b) => rank(b) - rank(a) || a.price - b.price),
    );
  }

  return build;
};

// ---- Output ----

const FOCUS_LABEL = {
  single: "gaming and single-core",
  multi: "multi-core",
  balanced: "all-round",
};

const reasonFor = (slot, product, build, profile, power) => {
  if (product.owned) return "You already have it: the build is chosen to fit it";

  const upgraded = build.upgraded.has(slot) ? " (upgraded with your leftover budget)" : "";
  const spec = (name) => getSpec(product, name);

  switch (slot) {
    case "cpu":
      return `Best ${FOCUS_LABEL[profile.cpuFocus]} performance for your needs within budget`;
    case "gpu":
      return `${spec("VRAM")}GB VRAM: the strongest card that fits your needs and budget`;
    case "motherboard":
      return `Matches the ${spec("Socket")} socket and ${spec("Memory Type")} memory`;
    case "ram":
      return `${spec("Capacity")}GB ${spec("Type")}${upgraded}`;
    case "storage":
      return `${spec("Capacity")}GB ${spec("Interface") ?? ""} ${spec("Type") ?? ""}`.trim() + upgraded;
    case "cooler":
      return `Supports the CPU socket and handles ${spec("Max TDP")}W`;
    case "case":
      return `Fits the ${getSpec(build.parts.motherboard, "Form Factor")} motherboard${build.parts.gpu ? " and the graphics card" : ""}`;
    case "psu":
      return `${spec("Wattage")}W covers the estimated ${power}W with headroom${upgraded}`;
    default:
      return "";
  }
};

const formatBuild = (tier, build, profile, scores) => {
  const checks = runChecks(build.parts);

  const components = {};
  for (const [slot, product] of Object.entries(build.parts)) {
    if (!product) continue;

    const { _id, name, slug, price, images, brand, specs } = product;
    components[slot] = {
      // An owned part shows its store price, but it is not counted in totalPrice
      product: { _id, name, slug, price: product.owned ? product.storePrice : price, images, brand, specs },
      ...(product.owned && { owned: true }),
      reason: reasonFor(slot, product, build, profile, checks.estimatedPower),
      ...(scores[slot] && { scoreSource: scores[slot].get(idOf(product))?.source }),
    };
  }

  return {
    tier,
    totalPrice: Math.round(build.total * 100) / 100,
    score: build.score,
    components,
    compatibility: checks,
  };
};

// ---- Entry points ----

const SLOT_NAMES = {
  cpu: "CPU",
  motherboard: "motherboard",
  ram: "RAM",
  gpu: "graphics card",
  storage: "storage",
  psu: "power supply",
  case: "case",
  cooler: "cooler",
};

// The user's own parts as the only choice of their slot, at price 0
// (storePrice keeps the real price for display)
const ownedPool = (owned) =>
  Object.fromEntries(
    Object.entries(owned).map(([slot, product]) => [
      slot,
      [{ ...product, price: 0, storePrice: product.price, owned: true }],
    ]),
  );

// Pure function: takes the parts already loaded, so it can be tested without a database.
// owned: { slot: product } of parts the user already has
export const recommendFromParts = (parts, profile, owned = {}) => {
  // Owned parts are scored with the store's parts, so their scores use the same scale
  const withOwned = (slot) => {
    const own = owned[slot];
    if (!own) return parts[slot];
    return [...parts[slot].filter((p) => idOf(p) !== idOf(own)), own];
  };
  const scores = {
    cpu: scoreProducts(withOwned("cpu"), "cpu"),
    gpu: scoreProducts(withOwned("gpu"), "gpu"),
  };

  const mine = ownedPool(owned);
  const notes = [...profile.notes];

  // Technical filters never remove an owned part, but the user is told when it is
  // below what their use needs
  const ownedCheck = technicalFilter({ ...parts, ...mine }, profile, scores);
  for (const slot of Object.keys(mine)) {
    if (!ownedCheck[slot].length) {
      notes.push(
        `Your ${SLOT_NAMES[slot]} is below what we recommend for your use: consider upgrading it later`,
      );
    }
  }
  const technical = { ...technicalFilter(parts, profile, scores), ...mine };

  const looks = {};
  for (const key of RELAX_ORDER) {
    if (profile.require[key] !== undefined) looks[key] = profile.require[key];
  }

  let candidates = [];
  let results = [];

  for (;;) {
    // Looks (color, brand) never remove an owned part either
    const pool = { ...lookFilter(technical, looks), ...mine };
    candidates = findCandidates(pool, profile, scores);

    results = pickTiers(candidates, profile).map(({ tier, picked, limit }) =>
      formatBuild(tier, upgrade(picked, limit, pool, profile), profile, scores),
    );

    if (results.length) {
      if (!results.some((r) => r.tier === "best")) {
        notes.push(
          "No build meets all your needs within your budget: the option below is slightly above it",
        );
      }
      break;
    }

    const next = RELAX_ORDER.find((key) => looks[key] !== undefined);
    if (!next) break;
    delete looks[next];
    notes.push(RELAX_NOTES[next]);
  }

  const missing = results.length ? [] : missingReasons(technical, profile);

  if (!results.length && !missing.length) {
    if (candidates.length) {
      const cheapest = Math.min(...candidates.map((c) => c.total));
      missing.push(
        `The cheapest build that meets your needs costs JOD ${Math.ceil(cheapest)}, above your budget`,
      );
    } else if (Object.keys(owned).length) {
      const names = Object.values(owned).map((p) => p.name).join(", ");
      missing.push(`No parts in stock are compatible with the parts you already have (${names})`);
    } else {
      missing.push("No compatible combination of parts is in stock for your needs");
    }
  }

  return { notes, results, missing };
};

// Loads the store's parts and the user's own parts (a wrong id or a product from
// another slot is a 400, from loadSelectedParts)
export const recommend = async (profile) => {
  const [parts, owned] = await Promise.all([
    loadAllParts(),
    loadSelectedParts(profile.owned),
  ]);

  const plain = Object.fromEntries(
    Object.entries(owned).map(([slot, product]) => [slot, product.toObject()]),
  );
  return recommendFromParts(parts, profile, plain);
};
