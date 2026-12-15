// turns the answers of the user into what the PC needs:
// targets     the speed we want to reach
// importance  how much each speed counts
// over        if more speed than the target is still useful

import { BUILDER_QUESTIONS } from "./builderQuestions.js";
import { httpError } from "./httpError.js";

// GPU score needed for each resolution and quality (Time Spy)
const GPU_TARGET = {
  "1080p": { low: 6000, high: 9500, ultra: 12500 },
  "1440p": { low: 10000, high: 15500, ultra: 20000 },
  "4k": { low: 17000, high: 25000, ultra: 31000 },
};

// GB of VRAM
const VRAM_BY_RESOLUTION = { "1080p": 8, "1440p": 12, "4k": 16 };

// CPU gaming score needed for each refresh rate
const CPU_GAMING_TARGET = { 60: 45, 144: 62, 240: 78, unsure: 60 };

// level: 1 light game, 2 medium, 3 heavy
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

const GAME_LEVEL_GPU = { 1: 0.6, 2: 0.9, 3: 1.1 };

// starting values for each usage
const BASE = {
  gaming: {
    label: "gaming",
    targets: { gpu: 0, cpuGaming: 0, cpuMulti: 9000 },
    importance: { gpu: 0.65, cpuGaming: 0.3, cpuMulti: 0.05 },
    over: { gpu: 0.35, cpuGaming: 0.15, cpuMulti: 0 },
    // new games are slow on 4 cores
    min: { ramGB: 16, vramGB: 8, cores: 6, storageGB: 1000 },
    require: { gpu: true },
  },
  creative: {
    label: "content creation",
    targets: { gpu: 9000, cpuGaming: 55, cpuMulti: 18000 },
    importance: { gpu: 0.3, cpuGaming: 0.2, cpuMulti: 0.5 },
    over: { gpu: 0.2, cpuGaming: 0.05, cpuMulti: 0.25 },
    min: { ramGB: 32, vramGB: 8, cores: 8, storageGB: 1000 },
    require: { gpu: true },
  },
  work: {
    label: "programming and work",
    targets: { gpu: 0, cpuGaming: 45, cpuMulti: 8000 },
    importance: { gpu: 0, cpuGaming: 0.45, cpuMulti: 0.55 },
    over: { gpu: 0, cpuGaming: 0.05, cpuMulti: 0.15 },
    min: { ramGB: 16, storageGB: 512 },
    require: { gpu: false },
  },
  ai: {
    label: "AI and data science",
    targets: { gpu: 12000, cpuGaming: 0, cpuMulti: 14000 },
    importance: { gpu: 0.8, cpuGaming: 0, cpuMulti: 0.2 },
    over: { gpu: 0.3, cpuGaming: 0, cpuMulti: 0.05 },
    min: { ramGB: 32, vramGB: 12, storageGB: 1000 },
    require: { gpu: true, nvidia: true },
    notes: ["AI frameworks run best on NVIDIA GPUs (CUDA)"],
  },
};

// what each answer changes
const EFFECTS = {
  ray_tracing: {
    yes: { gpuScale: 1.2, prefer: { nvidia: true }, note: "NVIDIA cards are stronger in ray tracing" },
  },
  vr: {
    yes: { target: { gpu: 15000 }, note: "VR needs a strong graphics card" },
  },
  streaming: {
    yes: {
      target: { cpuMulti: 15000 },
      importance: { cpuMulti: 0.15 },
      min: { ramGB: 32 },
      prefer: { nvidia: true },
      note: "Streaming needs extra CPU cores; NVIDIA's NVENC encoder helps too",
    },
  },

  creative_type: {
    video: {
      target: { cpuMulti: 20000, gpu: 10000 },
      importance: { cpuMulti: 0.2 },
      min: { ramGB: 32 },
      prefer: { nvme: true },
    },
    "3d": { importance: { gpu: 0.1 } },
    design: { target: { cpuGaming: 60, cpuMulti: 12000 }, importance: { cpuGaming: 0.2 } },
    motion: { target: { cpuMulti: 22000, gpu: 12000 }, min: { ramGB: 32 } },
    audio: {
      target: { cpuGaming: 60 },
      importance: { cpuGaming: 0.3 },
      prefer: { quiet: true },
    },
  },
  creative_apps: {
    premiere: { target: { cpuMulti: 20000, gpu: 9000 } },
    davinci: {
      target: { gpu: 14000 },
      importance: { gpu: 0.2 },
      note: "DaVinci Resolve uses the GPU heavily",
    },
    after_effects: {
      target: { cpuGaming: 62 },
      min: { ramGB: 32 },
      note: "After Effects needs a lot of RAM and a fast single core",
    },
    blender: {
      target: { gpu: 14000 },
      require: { nvidia: true },
      note: "Blender renders much faster on NVIDIA (CUDA / OptiX)",
    },
    maya: { target: { cpuMulti: 30000 }, importance: { cpuMulti: 0.1 } },
    cinema4d: { target: { cpuMulti: 30000 }, importance: { cpuMulti: 0.1 } },
    unreal: { target: { gpu: 17000 }, importance: { gpu: 0.2 }, min: { vramGB: 12, ramGB: 32 } },
    photoshop: { target: { cpuGaming: 60 }, min: { ramGB: 32 } },
    illustrator: { target: { cpuGaming: 55 } },
    fl_studio: { target: { cpuGaming: 62 }, importance: { cpuGaming: 0.2 } },
    ableton: { target: { cpuGaming: 62 }, importance: { cpuGaming: 0.2 } },
  },
  video_resolution: {
    "4k": { target: { cpuMulti: 24000, gpu: 13000 }, min: { storageGB: 2000 } },
    "6k": {
      target: { cpuMulti: 30000, gpu: 18000 },
      min: { ramGB: 64, vramGB: 12, storageGB: 2000 },
    },
  },
  render_engine: {
    gpu: { target: { gpu: 20000 }, importance: { gpu: 0.5 }, min: { vramGB: 12 } },
    cpu: {
      target: { cpuMulti: 35000 },
      importance: { cpuMulti: 0.5, gpu: -0.15 },
      over: { cpuMulti: 0.6 },
      overCap: { gpu: 0.05 },
    },
  },
  project_size: {
    large: { ramMultiplier: 2, storageAdd: 1000 },
  },

  work_type: {
    office: {},
    web: { target: { cpuMulti: 14000, cpuGaming: 55 } },
    mobile: { target: { cpuMulti: 18000 }, min: { ramGB: 32 } },
    gamedev: {
      target: { gpu: 12000, cpuMulti: 20000 },
      importance: { gpu: 0.4 },
      over: { gpu: 0.1 },
      min: { ramGB: 32 },
      require: { gpu: true },
    },
    devops: { target: { cpuMulti: 20000 }, min: { ramGB: 32 } },
  },
  heavy_compile: {
    yes: {
      target: { cpuMulti: 28000 },
      importance: { cpuMulti: 0.3 },
      min: { ramGB: 32 },
      note: "Compiling scales with CPU cores",
    },
  },
  containers: {
    few: { min: { ramGB: 32 } },
    many: {
      target: { cpuMulti: 24000 },
      min: { ramGB: 64 },
      note: "Many containers or VMs need lots of RAM",
    },
  },
  emulators: {
    yes: { min: { ramGB: 32 } },
  },
  monitors: {
    2: { min: { displayOutputs: 2 } },
    3: {
      target: { gpu: 4000 },
      min: { displayOutputs: 3 },
      require: { gpu: true },
      note: "3 or more monitors need a dedicated graphics card",
    },
  },

  ai_task: {
    inference: { target: { gpu: 12000 } },
    training: { target: { gpu: 20000, cpuMulti: 18000 }, min: { vramGB: 16 } },
    data_science: {
      target: { cpuMulti: 22000 },
      importance: { cpuMulti: 0.3 },
      min: { ramGB: 64 },
    },
  },
  model_size: {
    small: { min: { vramGB: 8 } },
    medium: { target: { gpu: 18000 }, min: { vramGB: 16 } },
    large: {
      target: { gpu: 25000 },
      min: { vramGB: 24, ramGB: 64 },
      note: "70B+ models need quantization on one GPU: we pick the most VRAM available",
    },
  },
  dataset_size: {
    large: { min: { ramGB: 64, storageGB: 2000 } },
  },

  side_gaming: {
    light: {
      target: { gpu: 7000, cpuGaming: 50 },
      importance: { gpu: 0.15, cpuGaming: 0.1 },
      require: { gpu: true },
    },
    heavy: {
      target: { gpu: 15500, cpuGaming: 65 },
      importance: { gpu: 0.35, cpuGaming: 0.15 },
      over: { gpu: 0.2 },
      require: { gpu: true },
    },
  },

  quiet: {
    yes: { prefer: { quiet: true } },
  },
  upgrade: {
    yes: {
      prefer: { newPlatform: true },
      note: "We prefer newer platforms (AM5 / LGA1851, DDR5) for upgrades",
    },
  },
  wifi: {
    yes: { require: { wifi: true } },
  },
  size: {
    compact: { require: { compact: true } },
  },
};

// price range of each build, as a part of the budget
const TIERS = {
  strict: { budget: 0.85, best: 1 },
  slight: { budget: 0.85, best: 1, premium: 1.1 },
  flexible: { budget: 0.85, best: 1, premium: 1.2 },
};

const RESOLUTION_LABEL = { "1080p": "1080p", "1440p": "1440p", "4k": "4K" };
const GRAPHICS_LABEL = { low: "Low", high: "High", ultra: "Ultra" };

// a question is shown only if the answers before it match its showIf
const isShown = (question, answers) =>
  Object.entries(question.showIf ?? {}).every(([id, wanted]) =>
    [answers[id]].flat().some((a) => [wanted].flat().includes(a)),
  );

// ignores unknown keys and questions that were not shown
export const validateAnswers = (raw) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw httpError(400, "Answers must be an object");
  }

  const answers = {};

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

    if (!Array.isArray(value) || !value.every((v) => allowed.includes(v))) {
      throw httpError(400, `Invalid answer for "${question.text}"`);
    }
    answers[question.id] = [...new Set(value)];
  }

  return answers;
};

const METRICS = ["gpu", "cpuGaming", "cpuMulti"];

const raise = (object, values = {}) => {
  for (const [key, value] of Object.entries(values)) {
    object[key] = Math.max(object[key] ?? 0, value);
  }
};

const round2 = (n) => Math.round(n * 100) / 100;

function gamingTargets(answers) {
  const resolution = GPU_TARGET[answers.resolution] ? answers.resolution : "1080p";
  const graphics = GPU_TARGET[resolution][answers.graphics] ? answers.graphics : "high";
  let gpu = GPU_TARGET[resolution][graphics];
  let cpuGaming = CPU_GAMING_TARGET[answers.refresh_rate] ?? CPU_GAMING_TARGET.unsure;
  let cpuImportance = answers.refresh_rate === "240" ? 0.15 : 0;

  const games = (answers.games ?? []).map((g) => GAMES[g]).filter(Boolean);
  if (games.length) {
    gpu *= GAME_LEVEL_GPU[Math.max(...games.map((g) => g.level))];
    const cpuHeavy = games.filter((g) => g.load === "cpu").length > games.length / 2;
    if (cpuHeavy) {
      cpuGaming += 5;
      cpuImportance += 0.2;
    }
    if (games.some((g) => g.load === "cpu" && g.level === 3)) cpuGaming += 8;
  }
  if (answers.refresh_rate === "60") gpu *= 0.85;

  return {
    targets: { gpu: Math.round(gpu), cpuGaming: Math.min(cpuGaming, 95) },
    cpuImportance,
    // low settings need less VRAM
    vramGB: graphics === "low" ? 8 : VRAM_BY_RESOLUTION[resolution],
    goal: `${RESOLUTION_LABEL[resolution]} · ${GRAPHICS_LABEL[graphics]} settings`,
  };
}

export const buildProfile = (rawAnswers) => {
  const answers = validateAnswers(rawAnswers);
  const base = BASE[answers.usage];

  const targets = { ...base.targets };
  const importance = { ...base.importance };
  const over = { ...base.over };
  let gpuScale = 1;
  let storageAdd = 0;
  let ramMultiplier = 1;

  const profile = {
    budget: answers.budget,
    goal: base.label,
    min: { ...base.min },
    require: { ...base.require },
    prefer: {},
    owned: answers.owned_parts ?? {},
    notes: [...(base.notes ?? [])],
  };

  if (answers.usage === "gaming") {
    const gaming = gamingTargets(answers);
    raise(targets, gaming.targets);
    profile.goal = gaming.goal;
    importance.cpuGaming += gaming.cpuImportance;
    raise(profile.min, { vramGB: gaming.vramGB });
    (answers.games ?? []).forEach((g) => raise(profile.min, GAMES[g]?.min));
  }

  const overCaps = {};
  const apply = (effect) => {
    if (!effect) return;
    raise(targets, effect.target);
    raise(over, effect.over);
    for (const [key, value] of Object.entries(effect.overCap ?? {})) {
      overCaps[key] = Math.min(overCaps[key] ?? Infinity, value);
    }
    for (const [key, value] of Object.entries(effect.importance ?? {})) importance[key] += value;
    if (effect.gpuScale) gpuScale = Math.max(gpuScale, effect.gpuScale);
    if (effect.storageAdd) storageAdd += effect.storageAdd;
    if (effect.ramMultiplier) ramMultiplier = Math.max(ramMultiplier, effect.ramMultiplier);
    raise(profile.min, effect.min);
    Object.assign(profile.require, effect.require);
    Object.assign(profile.prefer, effect.prefer);
    if (effect.note && !profile.notes.includes(effect.note)) profile.notes.push(effect.note);
  };

  for (const [questionId, value] of Object.entries(answers)) {
    const table = EFFECTS[questionId];
    if (!table) continue;
    [value].flat().forEach((v) => apply(table[v]));
  }

  if (answers.storage && answers.storage !== "unsure") {
    raise(profile.min, { storageGB: Number(answers.storage) });
  }

  targets.gpu = Math.round(targets.gpu * gpuScale);
  for (const [key, cap] of Object.entries(overCaps)) over[key] = Math.min(over[key], cap);

  for (const key of METRICS) if (!targets[key]) importance[key] = 0;
  // make the importance numbers add up to 1
  const sum = METRICS.reduce((s, key) => s + importance[key], 0) || 1;
  for (const key of METRICS) importance[key] = round2(importance[key] / sum);

  profile.targets = targets;
  profile.importance = importance;
  profile.over = over;

  profile.min.storageGB = (profile.min.storageGB ?? 0) + storageAdd;
  profile.min.ramGB = Math.min(profile.min.ramGB * ramMultiplier, 128);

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

  if (profile.owned.gpu) profile.require.gpu = true;

  profile.tiers = TIERS[answers.budget_flex ?? "slight"];

  return profile;
};
