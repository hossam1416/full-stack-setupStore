// 1. remove the parts that don't match what the user needs
// 2. try every CPU with every GPU, with the cheapest parts that work with them
// 3. give each build a score and pick the best ones for the budget

import { loadAllParts, loadSelectedParts } from "./builderParts.js";
import { BUILDER_SLOTS } from "./builderSlots.js";
import { getSpec, getNumber, getList, runChecks, drawOf } from "./compatibility.js";
import { scoreProducts } from "./performance.js";

const METRICS = ["gpu", "cpuGaming", "cpuMulti"];
const METRIC_SLOT = { gpu: "gpu", cpuGaming: "cpu", cpuMulti: "cpu" };

// builds with almost the same score: take the cheaper one
const SCORE_TOLERANCE = 2;
// limit on the extra score for going above the target
const MAX_OVER = 1;
const PREFERENCE_BONUS = 3;
const QUIET_TDP_HEADROOM = 1.3;
// these need a better board than the entry ones
const STRONG_CPU_DRAW = 150;
const PREMIUM_PAIR_PRICE = 750;
const ENTRY_CHIPSETS = ["a520", "a620", "h610"];
// expensive builds get at least 32GB
const RAM_32_FROM = 600;
// big PSUs should be gold or better
const GOLD_FROM_WATTS = 750;
const PSU_UPGRADE_MAX_EXTRA_WATTS = 200;
// a fast GPU needs a fast CPU, or it will be limited
const GPU_PER_CPU_POINT = 500;
const BOTTLENECK_PENALTY = 0.6;
// under 90% of the target we tell the user
const REACH_NOTE_BELOW = 0.9;
// under 70% of the budget we explain the money left
const LEFTOVER_FROM = 0.7;
// more power is not useful for every usage (office work)
const POWER_HELPS_FROM = 0.15;
const MAX_MIN_GAIN = 1.15;
const POWER_TOLERANCE = 0.03;

const NEW_PLATFORMS = ["am5", "lga1851"];

// if nothing fits, we drop these one by one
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

const norm = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();
const num = (product, name) => getNumber(product, name) ?? 0;
const idOf = (product) => product._id.toString();
const efficiencyOf = (psu) => EFFICIENCY_RANK[norm(getSpec(psu, "Efficiency"))] ?? 0;

const gpuChipset = (gpu) => {
  const chipset = norm(getSpec(gpu, "Chipset"));
  if (chipset) return chipset;

  const name = norm(gpu.name);
  if (/rtx|gtx|geforce/.test(name)) return "nvidia";
  if (/radeon|\brx\s?\d/.test(name)) return "amd";
  if (/\barc\b/.test(name)) return "intel";
  return "";
};

// needs that we never drop
const technicalFilter = (parts, profile, scores) => {
  const { min, require: req, importance } = profile;
  const needsCpuGaming = importance.cpuGaming > 0;

  return {
    cpu: parts.cpu.filter(
      (p) =>
        scores.cpuMulti.has(idOf(p)) &&
        (!needsCpuGaming || scores.cpuGaming.has(idOf(p))) &&
        num(p, "Cores") >= (min.cores ?? 0),
    ),
    gpu: parts.gpu.filter(
      (p) =>
        scores.gpu.has(idOf(p)) &&
        num(p, "VRAM") >= (min.vramGB ?? 0) &&
        num(p, "Display Outputs") >= (min.displayOutputs ?? 0) &&
        (!req.nvidia || gpuChipset(p) === "nvidia"),
    ),
    motherboard: parts.motherboard.filter(
      (p) =>
        (!req.wifi || norm(getSpec(p, "WiFi")) === "yes") &&
        (!req.compact || ["mini-itx", "micro-atx"].includes(norm(getSpec(p, "Form Factor")))),
    ),
    ram: parts.ram.filter((p) => num(p, "Capacity") >= (min.ramGB ?? 0)),
    // Windows on a hard drive is too slow
    storage: parts.storage.filter(
      (p) => num(p, "Capacity") >= (min.storageGB ?? 0) && norm(getSpec(p, "Type")) !== "hdd",
    ),
    // compact = doesn't fit an ATX board
    case: parts.case.filter(
      (p) =>
        !req.compact ||
        !getList(p, "Supported Form Factors").some((f) => f === "atx" || f === "e-atx"),
    ),
    cooler: parts.cooler,
    psu: parts.psu,
  };
};

// looks, dropped if nothing fits
const lookFilter = (pool, looks) => ({
  ...pool,
  cpu: looks.cpuBrand ? pool.cpu.filter((p) => norm(p.brand).includes(looks.cpuBrand)) : pool.cpu,
  gpu: looks.gpuBrand ? pool.gpu.filter((p) => gpuChipset(p) === looks.gpuBrand) : pool.gpu,
  case: pool.case.filter(
    (p) =>
      (!looks.color || norm(getSpec(p, "Color")) === looks.color) &&
      (looks.rgb === undefined || norm(getSpec(p, "RGB")) === (looks.rgb ? "yes" : "no")),
  ),
});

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
      reasons.push(
        `No graphics card in stock matches your needs${needs.length ? ` (${needs.join(", ")})` : ""}`,
      );
    } else if (slot === "ram") {
      reasons.push(`No RAM kit in stock with at least ${min.ramGB}GB`);
    } else if (slot === "storage") {
      reasons.push(`No SSD in stock with at least ${min.storageGB}GB`);
    } else {
      reasons.push(`No ${slot} in stock matches your needs`);
    }
  }

  return reasons;
};

// lists are sorted by price, so find() gives the cheapest part that fits

const pickCoolers = (cpu, pool, profile) => {
  const socket = norm(getSpec(cpu, "Socket"));
  const tdpNeeded = (drawOf(cpu) ?? 0) * (profile.prefer.quiet ? QUIET_TDP_HEADROOM : 1);

  const coolers = pool.cooler.filter(
    (c) => getList(c, "Socket Support").includes(socket) && num(c, "Max TDP") >= tdpNeeded,
  );

  // quiet PC: lowest noise first
  return profile.prefer.quiet
    ? [...coolers].sort(
        (a, b) => num(a, "Noise Level") - num(b, "Noise Level") || a.price - b.price,
      )
    : coolers;
};

const boardsFor = (cpu, gpu, pool) => {
  const socket = norm(getSpec(cpu, "Socket"));
  const strong =
    (drawOf(cpu) ?? 0) >= STRONG_CPU_DRAW || cpu.price + (gpu?.price ?? 0) >= PREMIUM_PAIR_PRICE;
  return pool.motherboard.filter(
    (b) =>
      norm(getSpec(b, "Socket")) === socket &&
      !(strong && ENTRY_CHIPSETS.includes(norm(getSpec(b, "Chipset")))),
  );
};

const pickStorage = (board, pool, profile) => {
  const hasM2 = num(board, "M2 Slots") >= 1;
  const isNvme = (s) => norm(getSpec(s, "Interface")) === "nvme";

  return (
    (profile.prefer.nvme && hasM2 && pool.storage.find(isNvme)) ||
    pool.storage.find((s) => hasM2 || !isNvme(s))
  );
};

const fitsCase = (pcCase, board, gpu, cooler) => {
  const formFactor = norm(getSpec(board, "Form Factor"));
  const gpuLength = gpu ? getNumber(gpu, "Length") : undefined;
  const coolerType = norm(getSpec(cooler, "Type"));
  const coolerHeight = coolerType === "air" ? getNumber(cooler, "Height") : undefined;
  const radiator = coolerType === "liquid" ? getNumber(cooler, "Radiator Size") : undefined;

  return (
    getList(pcCase, "Supported Form Factors").includes(formFactor) &&
    (gpuLength === undefined || num(pcCase, "Max GPU Length") >= gpuLength) &&
    (coolerHeight === undefined || num(pcCase, "Max Cooler Height") >= coolerHeight) &&
    (radiator === undefined || num(pcCase, "Max Radiator Size") >= radiator)
  );
};

const pickPsu = (parts, pool) => {
  const { recommendedWattage } = runChecks(parts);
  const caseSizes = getList(parts.case, "PSU Form Factor");

  return pool.psu.find(
    (p) =>
      num(p, "Wattage") >= recommendedWattage &&
      (!caseSizes.length || caseSizes.includes(norm(getSpec(p, "Form Factor") || "atx"))) &&
      (recommendedWattage < GOLD_FROM_WATTS || efficiencyOf(p) >= EFFICIENCY_RANK["80+ gold"]),
  );
};

// chosen together, because a tall cooler or a small case changes the others
const pickCoolerCaseAndPsu = (cpu, gpu, board, coolers, pool, profile, others) => {
  let best;

  for (const cooler of coolers) {
    for (const pcCase of pool.case) {
      if (!fitsCase(pcCase, board, gpu, cooler)) continue;

      const psu = pickPsu({ cpu, gpu, motherboard: board, cooler, case: pcCase, ...others }, pool);
      if (!psu) continue;

      const cost = cooler.price + pcCase.price + psu.price;
      if (!best || cost < best.cost) best = { cooler, pcCase, psu, cost };
      break; // sorted by price, so the first one is the cheapest
    }
    if (best && profile.prefer.quiet) break;
  }

  return best;
};

// cheapest parts that work with this CPU and GPU
const cheapestPlatform = (cpu, gpu, pool, profile) => {
  const coolers = pickCoolers(cpu, pool, profile);
  if (!coolers.length) return null;

  const minRam = cpu.price + (gpu?.price ?? 0) >= RAM_32_FROM ? 32 : 0;
  let best = null;

  for (const board of boardsFor(cpu, gpu, pool)) {
    const memoryType = norm(getSpec(board, "Memory Type"));
    const ram =
      pool.ram.find((r) => norm(getSpec(r, "Type")) === memoryType && num(r, "Capacity") >= minRam) ??
      pool.ram.find((r) => norm(getSpec(r, "Type")) === memoryType);
    if (!ram) continue;

    const storage = pickStorage(board, pool, profile);
    if (!storage) continue;

    const rest = pickCoolerCaseAndPsu(cpu, gpu, board, coolers, pool, profile, { ram, storage });
    if (!rest) continue;

    const parts = {
      motherboard: board,
      ram,
      storage,
      cooler: rest.cooler,
      case: rest.pcCase,
      psu: rest.psu,
    };
    const total = Object.values(parts).reduce((sum, p) => sum + p.price, 0);

    if (!best || total < best.total) best = { parts, total };
  }

  return best;
};

// 1 = target reached, more than that adds only a little
const coverage = (value, target, over) => {
  const ratio = value / target;
  return Math.min(ratio, 1) + over * Math.min(Math.max(ratio - 1, 0), MAX_OVER);
};

const speedsOf = (cpu, gpu, scores) => ({
  gpu: gpu ? (scores.gpu.get(idOf(gpu))?.value ?? 0) : 0,
  cpuGaming: scores.cpuGaming.get(idOf(cpu))?.value ?? 0,
  cpuMulti: scores.cpuMulti.get(idOf(cpu))?.value ?? 0,
});

// reach: the weakest speed compared to its target
const scorePair = (cpu, gpu, profile, scores) => {
  const speeds = speedsOf(cpu, gpu, scores);
  let score = 0;
  let power = 0;
  let reach = 1;

  for (const metric of METRICS) {
    const target = profile.targets[metric];
    if (!target || !profile.importance[metric]) continue;
    score += profile.importance[metric] * coverage(speeds[metric], target, profile.over[metric]);
    power += profile.importance[metric] * (speeds[metric] / target);
    reach = Math.min(reach, speeds[metric] / target);
  }

  score *= 100;
  power *= 100;

  // slow CPU with a fast GPU loses points
  if (gpu && profile.importance.cpuGaming > 0) {
    const needed = speeds.gpu / GPU_PER_CPU_POINT;
    if (speeds.cpuGaming < needed) {
      score -= (needed - speeds.cpuGaming) * BOTTLENECK_PENALTY;
      power -= (needed - speeds.cpuGaming) * BOTTLENECK_PENALTY;
    }
  }

  if (profile.prefer.nvidia && gpu && gpuChipset(gpu) === "nvidia") score += PREFERENCE_BONUS;
  if (profile.prefer.newPlatform && NEW_PLATFORMS.includes(norm(getSpec(cpu, "Socket")))) {
    score += PREFERENCE_BONUS;
  }

  return { score: Math.round(score * 10) / 10, power: Math.round(power * 10) / 10, reach, speeds };
};

const findCandidates = (pool, profile, scores) => {
  // null = build without a GPU
  const gpuOptions = profile.require.gpu ? pool.gpu : [null, ...pool.gpu];
  const candidates = [];

  for (const cpu of pool.cpu) {
    for (const gpu of gpuOptions) {
      if (!gpu && norm(getSpec(cpu, "Integrated Graphics")) !== "yes") continue;

      const platform = cheapestPlatform(cpu, gpu, pool, profile);
      if (!platform) continue;

      candidates.push({
        parts: { cpu, gpu, ...platform.parts },
        total: cpu.price + (gpu?.price ?? 0) + platform.total,
        ...scorePair(cpu, gpu, profile, scores),
      });
    }
  }

  return candidates;
};

// best score under the limit
const pickBest = (candidates, limit) => {
  const affordable = candidates.filter((c) => c.total <= limit);
  if (!affordable.length) return null;

  const topScore = Math.max(...affordable.map((c) => c.score));
  return affordable
    .filter((c) => c.score >= topScore - SCORE_TOLERANCE)
    .sort((a, b) => a.total - b.total)[0];
};

// most power under the limit
const pickStrongest = (candidates, limit) => {
  const affordable = candidates.filter((c) => c.total <= limit);
  if (!affordable.length) return null;

  const topPower = Math.max(...affordable.map((c) => c.power));
  return affordable
    .filter((c) => c.power >= topPower * (1 - POWER_TOLERANCE))
    .sort((a, b) => a.total - b.total)[0];
};

const powerHelps = (profile) =>
  METRICS.reduce((sum, m) => sum + profile.importance[m] * profile.over[m], 0) >=
  POWER_HELPS_FROM;

const leavesMoney = (best, profile) => best.total < profile.budget * LEFTOVER_FROM;

// the other builds are shown only if they are really different from the best one
const pickTiers = (candidates, profile) => {
  const { budget: budgetRatio, best: bestRatio, premium: premiumRatio } = profile.tiers;
  const picks = [];

  const best = pickBest(candidates, profile.budget * bestRatio);

  if (best) {
    picks.push({ tier: "best", picked: best, limit: profile.budget * bestRatio });

    const budgetLimit = Math.min(profile.budget * budgetRatio, best.total * 0.9);
    const cheaper = pickBest(candidates, budgetLimit);
    if (cheaper) picks.unshift({ tier: "budget", picked: cheaper, limit: budgetLimit });

    if (leavesMoney(best, profile) && powerHelps(profile)) {
      const strongest = pickStrongest(candidates, profile.budget);
      if (strongest && strongest.power >= best.power * MAX_MIN_GAIN) {
        picks.push({ tier: "max", picked: strongest, limit: profile.budget });
        return picks;
      }
    }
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

// spend the money left on RAM, storage and PSU
const upgrade = (picked, limit, pool, profile) => {
  const maxRam = Math.max((profile.min.ramGB ?? 16) * 2, 32);
  const maxStorage = Math.max((profile.min.storageGB ?? 1000) * 2, 2000);
  const build = { ...picked, parts: { ...picked.parts }, upgraded: new Set() };
  let left = limit - build.total;

  const swap = (slot, options) => {
    const current = build.parts[slot];
    // don't upgrade a part that the user already has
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
    const caseSizes = getList(build.parts.case, "PSU Form Factor");
    swap(
      "psu",
      pool.psu.filter(
        (p) =>
          efficiencyOf(p) > efficiencyOf(psu) &&
          num(p, "Wattage") >= num(psu, "Wattage") &&
          num(p, "Wattage") <= num(psu, "Wattage") + PSU_UPGRADE_MAX_EXTRA_WATTS &&
          (!caseSizes.length || caseSizes.includes(norm(getSpec(p, "Form Factor") || "atx"))),
      ),
    );
  }

  return build;
};

const percent = (ratio) => Math.round(ratio * 100);

const coverText = (ratio, goal) =>
  ratio >= 1
    ? `Covers ${percent(ratio)}% of what ${goal} needs`
    : `Reaches ${percent(ratio)}% of what ${goal} needs`;

const reasonFor = (slot, product, build, profile, checks) => {
  if (product.owned) return "You already have it: the build is chosen to fit it";

  const upgraded = build.upgraded.has(slot) ? " (upgraded with your leftover budget)" : "";
  const spec = (name) => getSpec(product, name);
  const { targets, importance, goal } = profile;

  switch (slot) {
    case "cpu": {
      const metric = importance.cpuGaming >= importance.cpuMulti ? "cpuGaming" : "cpuMulti";
      if (!targets[metric]) return "Fast enough for your use, within budget";
      const kind = metric === "cpuGaming" ? "Gaming speed" : "Multi-core speed";
      return `${kind}: ${coverText(build.speeds[metric] / targets[metric], goal)}`;
    }
    case "gpu":
      if (!targets.gpu) return `${spec("VRAM")}GB VRAM`;
      return `${spec("VRAM")}GB VRAM. ${coverText(build.speeds.gpu / targets.gpu, goal)}`;
    case "motherboard":
      return `${spec("Chipset") ? `${spec("Chipset")} board: ` : ""}matches the ${spec("Socket")} socket and ${spec("Memory Type")} memory`;
    case "ram":
      return `${spec("Capacity")}GB ${spec("Type")}${upgraded}`;
    case "storage":
      return (
        `${spec("Capacity")}GB ${spec("Interface") ?? ""} ${spec("Type") ?? ""}`.trim() + upgraded
      );
    case "cooler":
      return `Supports the CPU socket and handles ${spec("Max TDP")}W (the CPU draws up to ${drawOf(build.parts.cpu)}W)`;
    case "case":
      return `Fits the ${getSpec(build.parts.motherboard, "Form Factor")} motherboard${build.parts.gpu ? " and the graphics card" : ""}`;
    case "psu":
      return `${spec("Wattage")}W for a ${checks.estimatedPower}W full-load draw: ${checks.recommendedWattage}W or more recommended${upgraded}`;
    default:
      return "";
  }
};

// % of each target
const coverageOf = (build, profile) =>
  Object.fromEntries(
    METRICS.filter((m) => profile.targets[m] && profile.importance[m]).map((m) => [
      m,
      percent(build.speeds[m] / profile.targets[m]),
    ]),
  );

const formatBuild = (tier, build, profile, scores) => {
  const checks = runChecks(build.parts);

  const components = {};
  for (const [slot, product] of Object.entries(build.parts)) {
    if (!product) continue;

    const { _id, name, slug, price, images, brand, specs, stock } = product;
    const source = (metric) => scores[metric].get(idOf(product))?.source;
    components[slot] = {
      product: {
        _id,
        name,
        slug,
        price: product.owned ? product.storePrice : price,
        images,
        brand,
        specs,
        stock,
      },
      ...(product.owned && { owned: true }),
      reason: reasonFor(slot, product, build, profile, checks),
      ...(slot === "cpu" && { scoreSource: source("cpuMulti") }),
      ...(slot === "gpu" && { scoreSource: source("gpu") }),
    };
  }

  return {
    tier,
    totalPrice: Math.round(build.total * 100) / 100,
    score: build.score,
    coverage: coverageOf(build, profile),
    components,
    compatibility: checks,
  };
};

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

// parts that the user has are the only choice in their slot, with price 0
const ownedPool = (owned) =>
  Object.fromEntries(
    Object.entries(owned).map(([slot, product]) => [
      slot,
      [{ ...product, price: 0, storePrice: product.price, owned: true }],
    ]),
  );

const reachNote = (picked, candidates, profile) => {
  if (!picked || picked.reach >= REACH_NOTE_BELOW) return null;

  const enough = candidates.filter((c) => c.reach >= 1).map((c) => c.total);
  const fully = enough.length
    ? ` About JOD ${Math.ceil(Math.min(...enough) / 50) * 50} would reach it fully.`
    : " No part in stock reaches it fully yet.";
  return `With this budget the build reaches about ${percent(picked.reach)}% of what ${profile.goal} needs.${fully}`;
};

const leftoverNote = (picks, results, profile) => {
  const best = picks.find((p) => p.tier === "best");
  if (!best || !leavesMoney(best.picked, profile)) return null;

  const price = results.find((r) => r.tier === "best").totalPrice;
  const left = Math.floor((profile.budget - price) / 10) * 10;
  const offered = picks.some((p) => p.tier === "max");
  return (
    `Everything ${profile.goal} needs costs about JOD ${Math.ceil(price / 10) * 10}: ` +
    `the other JOD ${left.toLocaleString("en-US")} would add power you'd hardly notice there.` +
    (offered
      ? ' Want it anyway? See "Most powerful for your budget".'
      : " Spending more wouldn't make this PC better for it.")
  );
};

const maxSummary = (max, best, profile) => {
  const { importance, targets } = profile;
  const cpuMetric = importance.cpuGaming >= importance.cpuMulti ? "cpuGaming" : "cpuMulti";
  const gains = [
    ["Graphics", "gpu"],
    ["CPU", cpuMetric],
  ]
    .filter(([, metric]) => targets[metric] && importance[metric] && best.speeds[metric])
    .map(([label, metric]) => [label, percent(max.speeds[metric] / best.speeds[metric] - 1)])
    .filter(([, gain]) => gain >= 10)
    .map(([label, gain]) => `${label} about ${gain}% faster`);

  const faster = gains.length ? `${gains.join(" and ")} than the best match. ` : "";
  return `${faster}More than ${profile.goal} needs: headroom for heavier work or a higher resolution later.`;
};

// no database here, so we can test it
export const recommendFromParts = (parts, profile, owned = {}) => {
  const withOwned = (slot) => {
    const own = owned[slot];
    if (!own) return parts[slot];
    return [...parts[slot].filter((p) => idOf(p) !== idOf(own)), own];
  };
  const scores = Object.fromEntries(
    METRICS.map((metric) => [metric, scoreProducts(withOwned(METRIC_SLOT[metric]), metric)]),
  );

  const mine = ownedPool(owned);
  const notes = [...profile.notes];

  // keep the user's part, but tell them if it's weak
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
  let picks = [];
  let pool = technical;

  for (;;) {
    pool = { ...lookFilter(technical, looks), ...mine };
    candidates = findCandidates(pool, profile, scores);
    picks = pickTiers(candidates, profile);

    if (picks.length) {
      if (!picks.some((p) => p.tier === "best")) {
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

  const main = picks.find((p) => p.tier === "best") ?? picks[0];
  const note = reachNote(main?.picked, candidates, profile);
  if (note) notes.push(note);

  const results = picks.map(({ tier, picked, limit }) =>
    formatBuild(tier, upgrade(picked, limit, pool, profile), profile, scores),
  );

  const leftover = leftoverNote(picks, results, profile);
  if (leftover) notes.push(leftover);
  const max = picks.find((p) => p.tier === "max");
  if (max) {
    const best = picks.find((p) => p.tier === "best");
    results.find((r) => r.tier === "max").summary = maxSummary(max.picked, best.picked, profile);
  }

  const missing = results.length ? [] : missingReasons(technical, profile);

  if (!results.length && !missing.length) {
    if (candidates.length) {
      const cheapest = Math.min(...candidates.map((c) => c.total));
      missing.push(
        `The cheapest build that meets your needs costs JOD ${Math.ceil(cheapest)}, above your budget`,
      );
    } else if (Object.keys(owned).length) {
      const names = Object.values(owned)
        .map((p) => p.name)
        .join(", ");
      missing.push(`No parts in stock are compatible with the parts you already have (${names})`);
    } else {
      missing.push("No compatible combination of parts is in stock for your needs");
    }
  }

  return { notes, results, missing };
};

export const recommend = async (profile) => {
  const [parts, owned] = await Promise.all([loadAllParts(), loadSelectedParts(profile.owned)]);

  const plain = Object.fromEntries(
    Object.entries(owned).map(([slot, product]) => [slot, product.toObject()]),
  );
  return recommendFromParts(parts, profile, plain);
};
