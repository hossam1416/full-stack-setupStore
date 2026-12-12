// PC recommendation engine.
//
//   profile (from builderProfile.js)  ->  up to 3 builds: budget / best / premium
//
// The idea: first REACH what the user needs (the profile's targets), then spend the rest
// where it is still worth something. A part far above the need adds little, so the money
// goes to a balanced build instead of the biggest number.
//
// Steps:
//   1. Load every in-stock part of every builder slot.
//   2. Technical filters (VRAM, NVIDIA, RAM size...): never relaxed.
//   3. Look filters (color, RGB, brands): relaxed one by one if nothing fits.
//   4. Try every CPU x GPU pair, build the cheapest SOUND platform around it (a board that
//      can feed the CPU, a cooler for its real heat, an SSD to boot from, a PSU with
//      headroom...) and score it against the targets.
//   5. Per tier: the best score within the tier's price limit, then spend the leftover
//      on upgrades (RAM, storage, PSU).
//
// Parts the user already owns (real products from the store) become the only choice
// of their slot, at price 0: every compatibility rule applies to them as usual.

import { loadAllParts, loadSelectedParts } from "./builderParts.js";
import { BUILDER_SLOTS } from "./builderSlots.js";
import { getSpec, getNumber, getList, runChecks, drawOf } from "./compatibility.js";
import { scoreProducts } from "./performance.js";

const METRICS = ["gpu", "cpuGaming", "cpuMulti"];
const METRIC_SLOT = { gpu: "gpu", cpuGaming: "cpu", cpuMulti: "cpu" };

// Builds within this many points count as equal: the cheaper one wins
const SCORE_TOLERANCE = 2;
// Going above a target is worth at most this much more (x the profile's "over")
const MAX_OVER = 1;
// Soft preferences (NVIDIA for ray tracing, a newer platform for upgrades) add this
const PREFERENCE_BONUS = 3;
// Extra cooling headroom when the user wants a quiet PC
const QUIET_TDP_HEADROOM = 1.3;
// A CPU that draws this much, or a CPU + GPU that cost this much, needs more than an
// entry board (A520 / A620 / H610)
const STRONG_CPU_DRAW = 150;
const PREMIUM_PAIR_PRICE = 750;
const ENTRY_CHIPSETS = ["a520", "a620", "h610"];
// From this CPU + GPU price, 16GB of RAM would hold the build back: 32GB at least
const RAM_32_FROM = 600;
// From this PSU size, a cheap bronze unit isn't good enough: gold or better
const GOLD_FROM_WATTS = 750;
// A leftover-budget PSU upgrade buys efficiency, not this many more watts
const PSU_UPGRADE_MAX_EXTRA_WATTS = 200;
// Games: a graphics card this fast needs a CPU with at least (GPU speed / this) gaming speed,
// or the CPU holds it back (RTX 5090 -> 96, RTX 4080 SUPER -> 57). Missing points cost score.
const GPU_PER_CPU_POINT = 500;
const BOTTLENECK_PENALTY = 0.6;
// Below this share of a target, the result says the budget falls short
const REACH_NOTE_BELOW = 0.9;
// When the best build costs less than this share of the budget, the result explains the
// money left, and offers the most powerful build within the budget (if power helps)
const LEFTOVER_FROM = 0.7;
// More power helps a use when going above its targets is worth at least this much
// (sum of importance x over): gaming, creative and AI yes, office work no
const POWER_HELPS_FROM = 0.15;
// The most powerful build is only offered when it is this much stronger than the best one
const MAX_MIN_GAIN = 1.15;
// Builds within this share of power count as equal: the cheaper one wins
const POWER_TOLERANCE = 0.03;

const NEW_PLATFORMS = ["am5", "lga1851"];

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

const norm = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();
const num = (product, name) => getNumber(product, name) ?? 0;
const idOf = (product) => product._id.toString();
const efficiencyOf = (psu) => EFFICIENCY_RANK[norm(getSpec(psu, "Efficiency"))] ?? 0;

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
  const { min, require: req, importance } = profile;
  const needsCpuGaming = importance.cpuGaming > 0;

  return {
    // The engine can only judge a CPU it can score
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
    // The drive the PC boots from is an SSD: a hard drive would make the whole PC feel slow
    storage: parts.storage.filter(
      (p) => num(p, "Capacity") >= (min.storageGB ?? 0) && norm(getSpec(p, "Type")) !== "hdd",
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
  cpu: looks.cpuBrand ? pool.cpu.filter((p) => norm(p.brand).includes(looks.cpuBrand)) : pool.cpu,
  gpu: looks.gpuBrand ? pool.gpu.filter((p) => gpuChipset(p) === looks.gpuBrand) : pool.gpu,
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

// ---- Building the platform ----

// Each pick* function returns the cheapest part that fits, or undefined when nothing fits.
// Every list in the pool is sorted by price, so .find() returns the cheapest match.

// Coolers that support the CPU socket and can handle its real heat (Max Power)
const pickCoolers = (cpu, pool, profile) => {
  const socket = norm(getSpec(cpu, "Socket"));
  const tdpNeeded = (drawOf(cpu) ?? 0) * (profile.prefer.quiet ? QUIET_TDP_HEADROOM : 1);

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

// A board for this CPU: same socket, and more than an entry chipset for a power-hungry CPU
// or an expensive build (an RTX 5090 doesn't go on the cheapest board of the store)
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

// PSU sized from the real parts: enough watts (with headroom and the GPU maker's minimum),
// the size the case takes, and gold or better for big units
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

// Cooler, case and PSU are chosen together: a tall cooler can rule out a cheap case,
// and a small case can need a (pricier) SFX power supply
const pickCoolerCaseAndPsu = (cpu, gpu, board, coolers, pool, profile, others) => {
  let best;

  for (const cooler of coolers) {
    for (const pcCase of pool.case) {
      if (!fitsCase(pcCase, board, gpu, cooler)) continue;

      const psu = pickPsu({ cpu, gpu, motherboard: board, cooler, case: pcCase, ...others }, pool);
      if (!psu) continue;

      const cost = cooler.price + pcCase.price + psu.price;
      if (!best || cost < best.cost) best = { cooler, pcCase, psu, cost };
      break; // cases are sorted by price: the first that works is the cheapest for this cooler
    }
    // Coolers are sorted quietest first: the first fit is the quietest
    if (best && profile.prefer.quiet) break;
  }

  return best;
};

// Cheapest sound motherboard + RAM + storage + cooler + case + PSU for a CPU/GPU pair
const cheapestPlatform = (cpu, gpu, pool, profile) => {
  const coolers = pickCoolers(cpu, pool, profile);
  if (!coolers.length) return null;

  // A strong CPU + GPU with 16GB of RAM would be held back by the memory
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

// ---- Scoring ----

// How well a speed covers its target: 1 = exactly reached. Above the target it keeps
// growing a little (profile.over), below it falls in proportion.
const coverage = (value, target, over) => {
  const ratio = value / target;
  return Math.min(ratio, 1) + over * Math.min(Math.max(ratio - 1, 0), MAX_OVER);
};

// The speeds of a CPU / GPU pair, on the absolute scales (0 when there is no GPU)
const speedsOf = (cpu, gpu, scores) => ({
  gpu: gpu ? (scores.gpu.get(idOf(gpu))?.value ?? 0) : 0,
  cpuGaming: scores.cpuGaming.get(idOf(cpu))?.value ?? 0,
  cpuMulti: scores.cpuMulti.get(idOf(cpu))?.value ?? 0,
});

// Score of a pair (about 100 when every target is exactly reached), its "reach": the share
// of the most-missed target (1 = everything reached), and its raw "power": the same sum
// without the limit above the targets (for the "most powerful for your budget" build)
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

  // Games: a CPU too slow for the graphics card holds it back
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

// Every CPU x GPU pair with its cheapest sound platform and its score
const findCandidates = (pool, profile, scores) => {
  // null = no graphics card in the build: tried only when one is not required
  const gpuOptions = profile.require.gpu ? pool.gpu : [null, ...pool.gpu];
  const candidates = [];

  for (const cpu of pool.cpu) {
    for (const gpu of gpuOptions) {
      // No graphics card at all: the CPU must have integrated graphics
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

// Best score within the limit; near-equal scores go to the cheaper build
const pickBest = (candidates, limit) => {
  const affordable = candidates.filter((c) => c.total <= limit);
  if (!affordable.length) return null;

  const topScore = Math.max(...affordable.map((c) => c.score));
  return affordable
    .filter((c) => c.score >= topScore - SCORE_TOLERANCE)
    .sort((a, b) => a.total - b.total)[0];
};

// The most raw power within the limit (no cap above the targets); near-equal power goes
// to the cheaper build
const pickStrongest = (candidates, limit) => {
  const affordable = candidates.filter((c) => c.total <= limit);
  if (!affordable.length) return null;

  const topPower = Math.max(...affordable.map((c) => c.power));
  return affordable
    .filter((c) => c.power >= topPower * (1 - POWER_TOLERANCE))
    .sort((a, b) => a.total - b.total)[0];
};

// Does going above the targets still help this use? (office work: no)
const powerHelps = (profile) =>
  METRICS.reduce((sum, m) => sum + profile.importance[m] * profile.over[m], 0) >=
  POWER_HELPS_FROM;

// The best build leaves a big part of the budget unspent
const leavesMoney = (best, profile) => best.total < profile.budget * LEFTOVER_FROM;

// Chooses the builds of each tier. "best" is chosen first, then the others are
// only kept when they are really different from it:
//   budget:  clearly cheaper (at most 90% of the best build's price)
//   max:     when "best" leaves a big part of the budget: the most powerful build within
//            the budget, if more power helps this use and it is clearly stronger
//   premium: clearly stronger (more than SCORE_TOLERANCE points); not with "max"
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
        return picks; // "max" is already stronger than an over-budget premium build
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

  // A more efficient PSU of about the same size (the cheapest such step up, not a 1000W unit)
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

// ---- Output ----

const percent = (ratio) => Math.round(ratio * 100);

// "Covers 128% of what 1440p · High settings needs" / "Reaches 85% of..."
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
      // the CPU speed that matters most for this use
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

// How much of each target the build reaches, in % (only the targets that count)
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
      // An owned part shows its store price, but it is not counted in totalPrice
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

// "The best build reaches 80% of 4K · Ultra; about JOD 2,300 would reach it fully"
const reachNote = (picked, candidates, profile) => {
  if (!picked || picked.reach >= REACH_NOTE_BELOW) return null;

  const enough = candidates.filter((c) => c.reach >= 1).map((c) => c.total);
  const fully = enough.length
    ? ` About JOD ${Math.ceil(Math.min(...enough) / 50) * 50} would reach it fully.`
    : " No part in stock reaches it fully yet.";
  return `With this budget the build reaches about ${percent(picked.reach)}% of what ${profile.goal} needs.${fully}`;
};

// "Everything 1080p · High settings needs costs about JOD 910: the other JOD 2,090 would add
// power you'd hardly notice there." Only when the best build leaves a big part of the budget.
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

// What the "max" build gains over the best one, e.g.
// "Graphics about 60% faster and CPU about 20% faster than the best match. ..."
// Only the speeds that count for this use, and only real gains (10% or more).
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

// Pure function: takes the parts already loaded, so it can be tested without a database.
// owned: { slot: product } of parts the user already has
export const recommendFromParts = (parts, profile, owned = {}) => {
  // Owned parts are scored with the store's parts, so their scores use the same scale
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
  let picks = [];
  let pool = technical;

  for (;;) {
    // Looks (color, brand) never remove an owned part either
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

  // A big part of the budget left: say why, and what the "max" build adds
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

// Loads the store's parts and the user's own parts (a wrong id or a product from
// another slot is a 400, from loadSelectedParts)
export const recommend = async (profile) => {
  const [parts, owned] = await Promise.all([loadAllParts(), loadSelectedParts(profile.owned)]);

  const plain = Object.fromEntries(
    Object.entries(owned).map(([slot, product]) => [slot, product.toObject()]),
  );
  return recommendFromParts(parts, profile, plain);
};
