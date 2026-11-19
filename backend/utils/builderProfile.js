// Turns the wizard answers into a "profile": what the recommendation engine
// should optimize for (weights), the minimum specs, hard requirements and preferences.
//
// How it works:
//   1. validateAnswers() keeps only valid answers to questions that were actually shown.
//   2. The profile starts from the base of the chosen usage (BASE).
//   3. Every answer applies an "effect" from the tables below.
//   4. finalize() resolves conflicts and clamps the numbers.
//
// To make recommendations more accurate, tune the numbers in the tables.

import { BUILDER_QUESTIONS } from "./builderQuestions.js";
import { httpError } from "./httpError.js";

// ---- Tables ----

// Starting point per usage. gpu = share of performance weight given to the GPU.
const BASE = {
  gaming: {
    gpu: 0.65,
    cpuFocus: "single",
    min: { ramGB: 16, vramGB: 8, cores: 6, storageGB: 1000 },
    require: { gpu: true },
  },
  creative: {
    gpu: 0.45,
    cpuFocus: "multi",
    min: { ramGB: 32, vramGB: 8, cores: 8, storageGB: 1000 },
    require: { gpu: true },
  },
  work: {
    gpu: 0.15,
    cpuFocus: "balanced",
    min: { ramGB: 16, cores: 4, storageGB: 512 },
    require: { gpu: false }, // integrated graphics is enough
  },
  ai: {
    gpu: 0.8,
    cpuFocus: "multi",
    min: { ramGB: 32, vramGB: 12, cores: 8, storageGB: 1000 },
    require: { gpu: true, nvidia: true },
    notes: ["AI frameworks run best on NVIDIA GPUs (CUDA)"],
  },
};

// load: which part the game stresses. level: 1 light, 2 medium, 3 heavy
const GAMES = {
  valorant: { load: "cpu", level: 1 },
  cs2: { load: "cpu", level: 1 },
  league: { load: "cpu", level: 1 },
  minecraft: { load: "cpu", level: 1 },
  fortnite: { load: "balanced", level: 2 },
  apex: { load: "balanced", level: 2 },
  gta5: { load: "balanced", level: 2 },
  warzone: { load: "balanced", level: 3 },
  elden_ring: { load: "gpu", level: 2 },
  cyberpunk: { load: "gpu", level: 3 },
  rdr2: { load: "gpu", level: 3 },
  flight_sim: { load: "cpu", level: 3, min: { vramGB: 12 } },
};

// Minimum GPU score (0-100, relative to the strongest GPU in the store) per game level
const GPU_SCORE_BY_LEVEL = { 1: 20, 2: 35, 3: 50 };

// What each answer changes (every field is optional):
//   gpu:       +/- change of the GPU weight
//   setGpu:    GPU weight for this kind of work (the highest one wins)
//   cpuFocus:  "single" | "multi"  (both voted = "balanced")
//   min:       minimum values, the highest one wins (VRAM is always an absolute
//              minimum: the biggest consumer cards have 24GB)
//   storageAdd, ramMultiplier: applied after all minimums
//   require / prefer: hard requirements / soft preferences
//   note:      reason shown to the user
const EFFECTS = {
  resolution: {
    "1080p": { gpu: -0.05 },
    "1440p": { gpu: 0.05, min: { vramGB: 12 } },
    "4k": { gpu: 0.15, min: { vramGB: 16, gpuScore: 65 } },
  },
  refresh_rate: {
    60: { gpu: 0.05 },
    240: { gpu: -0.1, cpuFocus: "single", note: "High refresh rates need a fast CPU" },
  },
  graphics: {
    low: { gpu: -0.1 },
    ultra: { gpu: 0.1, min: { vramGB: 12 } },
  },
  ray_tracing: {
    yes: { gpu: 0.05, prefer: { nvidia: true }, note: "NVIDIA cards are stronger in ray tracing" },
  },
  vr: {
    yes: { min: { gpuScore: 45 }, note: "VR needs a strong graphics card" },
  },
  streaming: {
    yes: {
      min: { cores: 8, ramGB: 32 },
      prefer: { nvidia: true },
      note: "Streaming needs extra CPU cores; NVIDIA's NVENC encoder helps too",
    },
  },

  creative_type: {
    video: { cpuFocus: "multi", min: { ramGB: 32 }, prefer: { nvme: true } },
    "3d": {}, // depends on render_engine
    design: { setGpu: 0.25 },
    motion: { setGpu: 0.35, min: { ramGB: 32 } },
    audio: { setGpu: 0.1, cpuFocus: "single", prefer: { quiet: true } },
  },
  creative_apps: {
    davinci: { gpu: 0.1, note: "DaVinci Resolve uses the GPU heavily" },
    after_effects: { min: { ramGB: 32 }, note: "After Effects needs a lot of RAM" },
    blender: {
      require: { nvidia: true },
      note: "Blender renders much faster on NVIDIA (CUDA / OptiX)",
    },
    maya: { cpuFocus: "multi", min: { cores: 12 } },
    cinema4d: { cpuFocus: "multi", min: { cores: 12 } },
    unreal: { gpu: 0.15, min: { vramGB: 12, ramGB: 32 } },
    fl_studio: { cpuFocus: "single" },
    ableton: { cpuFocus: "single" },
  },
  video_resolution: {
    "4k": { min: { storageGB: 2000 } },
    "6k": { min: { ramGB: 64, vramGB: 12, storageGB: 2000 } },
  },
  render_engine: {
    gpu: { setGpu: 0.7, min: { vramGB: 12 } },
    cpu: { setGpu: 0.25, min: { cores: 12 } },
  },
  project_size: {
    large: { ramMultiplier: 2, storageAdd: 1000 },
  },

  work_type: {
    office: {},
    web: { min: { cores: 6 } },
    mobile: { min: { ramGB: 32, cores: 8 } },
    gamedev: { setGpu: 0.45, min: { ramGB: 32 }, require: { gpu: true } },
    devops: { min: { cores: 8, ramGB: 32 } },
  },
  heavy_compile: {
    yes: { cpuFocus: "multi", min: { cores: 12 }, note: "Compiling scales with CPU cores" },
  },
  containers: {
    few: { min: { ramGB: 32 } },
    many: { min: { ramGB: 64, cores: 12 }, note: "Many containers or VMs need lots of RAM" },
  },
  emulators: {
    yes: { min: { ramGB: 32 } },
  },
  monitors: {
    2: { min: { displayOutputs: 2 } },
    3: {
      min: { displayOutputs: 3 },
      require: { gpu: true },
      note: "3 or more monitors need a dedicated graphics card",
    },
  },

  ai_task: {
    inference: {},
    training: { min: { vramGB: 16, cores: 8 } },
    data_science: { setGpu: 0.5, cpuFocus: "multi", min: { ramGB: 64 } },
  },
  model_size: {
    small: { min: { vramGB: 8 } },
    medium: { min: { vramGB: 16 } },
    large: {
      min: { vramGB: 24, ramGB: 64 },
      note: "70B+ models need quantization on one GPU: we pick the most VRAM available",
    },
  },
  dataset_size: {
    large: { min: { ramGB: 64, storageGB: 2000 } },
  },

  side_gaming: {
    light: { require: { gpu: true }, min: { gpuScore: 20 } },
    heavy: { gpu: 0.2, require: { gpu: true }, min: { gpuScore: 50 } },
  },

  quiet: {
    yes: { prefer: { quiet: true } },
  },
  upgrade: {
    yes: { prefer: { newPlatform: true }, note: "We prefer newer platforms (AM5 / LGA1851, DDR5) for upgrades" },
  },
  wifi: {
    yes: { require: { wifi: true } },
  },
  size: {
    compact: { require: { compact: true } },
  },
};

// Budget range of each result, as a share of the budget
const TIERS = {
  strict: { budget: 0.85, best: 1 },
  slight: { budget: 0.85, best: 1, premium: 1.1 },
  flexible: { budget: 0.85, best: 1, premium: 1.2 },
};

// ---- Validation ----

// A question is shown when every showIf condition matches an answer given so far
const isShown = (question, answers) =>
  Object.entries(question.showIf ?? {}).every(([id, wanted]) =>
    [answers[id]].flat().some((a) => [wanted].flat().includes(a)),
  );

// Returns clean answers, or throws a 400 error with a clear message.
// Answers to questions that were not shown, and unknown keys, are ignored.
export const validateAnswers = (raw) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw httpError(400, "Answers must be an object");
  }

  const answers = {};

  // In order, so showIf only sees answers that are already validated
  for (const question of BUILDER_QUESTIONS) {
    if (!isShown(question, answers)) continue;

    const value = raw[question.id];
    const empty =
      value === undefined ||
      value === null ||
      value === "" ||
      (Array.isArray(value) && value.length === 0) ||
      (typeof value === "object" && Object.keys(value).length === 0);

    if (empty) {
      if (question.required) {
        throw httpError(400, `Please answer: "${question.text}"`);
      }
      continue;
    }

    if (question.type === "number") {
      const n = Number(value);
      if (!Number.isFinite(n) || n < question.min || n > question.max) {
        throw httpError(
          400,
          `"${question.text}" must be between ${question.min} and ${question.max}`,
        );
      }
      answers[question.id] = n;
      continue;
    }

    const allowed = question.options.map((o) => o.value);

    // { slot: productId }. Only the shape is checked here: the products themselves
    // are loaded (and checked to be in the right slot) by the engine
    if (question.type === "parts") {
      const valid =
        typeof value === "object" &&
        !Array.isArray(value) &&
        Object.entries(value).every(
          ([slot, id]) => allowed.includes(slot) && typeof id === "string" && id.trim(),
        );
      if (!valid) {
        throw httpError(400, `Invalid answer for "${question.text}"`);
      }
      answers[question.id] = value;
      continue;
    }

    if (question.type === "single") {
      if (!allowed.includes(value)) {
        throw httpError(400, `Invalid answer for "${question.text}"`);
      }
      answers[question.id] = value;
      continue;
    }

    // multi
    if (!Array.isArray(value) || !value.every((v) => allowed.includes(v))) {
      throw httpError(400, `Invalid answer for "${question.text}"`);
    }
    answers[question.id] = [...new Set(value)];
  }

  return answers;
};

// ---- Profile ----

const raiseMin = (min, values = {}) => {
  for (const [key, value] of Object.entries(values)) {
    min[key] = Math.max(min[key] ?? 0, value);
  }
};

const round2 = (n) => Math.round(n * 100) / 100;

export const buildProfile = (rawAnswers) => {
  const answers = validateAnswers(rawAnswers);
  const base = BASE[answers.usage];

  // Collected while applying effects, resolved in the end
  let gpuWeight = base.gpu;
  const gpuSets = [];
  const focusVotes = new Set();
  let storageAdd = 0;
  let ramMultiplier = 1;

  const profile = {
    budget: answers.budget,
    min: { ...base.min },
    require: { ...base.require },
    prefer: {},
    // Parts the user already has: { slot: productId }
    owned: answers.owned_parts ?? {},
    notes: [...(base.notes ?? [])],
  };

  const apply = (effect) => {
    if (!effect) return;
    if (effect.gpu) gpuWeight += effect.gpu;
    if (effect.setGpu !== undefined) gpuSets.push(effect.setGpu);
    if (effect.cpuFocus) focusVotes.add(effect.cpuFocus);
    if (effect.storageAdd) storageAdd += effect.storageAdd;
    if (effect.ramMultiplier) ramMultiplier = Math.max(ramMultiplier, effect.ramMultiplier);
    raiseMin(profile.min, effect.min);
    Object.assign(profile.require, effect.require);
    Object.assign(profile.prefer, effect.prefer);
    if (effect.note && !profile.notes.includes(effect.note)) {
      profile.notes.push(effect.note);
    }
  };

  // Games: what most of them stress decides the CPU/GPU balance,
  // the heaviest one decides the minimum GPU
  const games = (answers.games ?? []).map((g) => GAMES[g]).filter(Boolean);
  if (games.length) {
    const cpuGames = games.filter((g) => g.load === "cpu").length;
    const gpuGames = games.filter((g) => g.load === "gpu").length;

    if (cpuGames > gpuGames) apply({ gpu: -0.1, cpuFocus: "single" });
    if (gpuGames > cpuGames) apply({ gpu: 0.1 });

    const heaviest = Math.max(...games.map((g) => g.level));
    apply({ min: { gpuScore: GPU_SCORE_BY_LEVEL[heaviest] } });
    games.forEach((g) => apply({ min: g.min }));
  }

  // Every other answer: look its effect up in the table
  for (const [questionId, value] of Object.entries(answers)) {
    const table = EFFECTS[questionId];
    if (!table) continue;
    [value].flat().forEach((v) => apply(table[v]));
  }

  // Storage answer ("unsure" keeps the usage default)
  if (answers.storage && answers.storage !== "unsure") {
    raiseMin(profile.min, { storageGB: Number(answers.storage) });
  }

  // --- Resolve ---

  // The most demanding kind of work sets the base GPU weight, then the +/- changes apply
  if (gpuSets.length) gpuWeight += Math.max(...gpuSets) - base.gpu;
  gpuWeight = Math.min(Math.max(gpuWeight, 0.1), 0.9);
  profile.weights = { cpu: round2(1 - gpuWeight), gpu: round2(gpuWeight) };

  profile.cpuFocus =
    focusVotes.size === 2 ? "balanced" : ([...focusVotes][0] ?? base.cpuFocus);

  profile.min.storageGB = (profile.min.storageGB ?? 0) + storageAdd;
  profile.min.ramGB = Math.min(profile.min.ramGB * ramMultiplier, 128);

  // Brand and look preferences are hard filters, unless they clash with a technical need
  if (answers.cpu_brand && answers.cpu_brand !== "any") {
    profile.require.cpuBrand = answers.cpu_brand;
  }
  if (answers.gpu_brand && answers.gpu_brand !== "any") {
    if (profile.require.nvidia && answers.gpu_brand !== "nvidia") {
      profile.notes.push(
        "You preferred an AMD graphics card, but your work needs NVIDIA, so we chose NVIDIA",
      );
    } else {
      profile.require.gpuBrand = answers.gpu_brand;
    }
  }
  if (answers.color && answers.color !== "any") profile.require.color = answers.color;
  if (answers.rgb && answers.rgb !== "any") profile.require.rgb = answers.rgb === "yes";

  // An owned graphics card is always part of the build
  if (profile.owned.gpu) profile.require.gpu = true;

  profile.tiers = TIERS[answers.budget_flex ?? "slight"];

  return profile;
};
