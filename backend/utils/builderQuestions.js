// Questions of the "recommend me a PC" wizard, in the order they are asked.
// The frontend renders them as they come from GET /api/builder/questions.
//
// type:    "single" (one option) | "multi" (several options) | "number"
//          | "parts" (options are builder slots; the answer maps each chosen slot
//            to a product id from the store: { gpu: "<id>", case: "<id>" })
// showIf:  { questionId: value | [values] }  -> the question is shown only when
//          EVERY listed question has one of those values (for "multi" answers,
//          any selected value counts). No showIf = always shown.
// group:   "extra" = optional preferences, shown on a last skippable screen.
//          No group = a main question.
// help:    one line under the question: what the answer changes in the build.
// "unsure" options let the user skip what they don't know: the engine then uses a middle value.
// What each answer changes in the recommendation lives in the profile step, not here.

const UNSURE = { value: "unsure", label: "Not sure" };
const YES_NO = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

export const BUILDER_QUESTIONS = [
  // ---------- 1. Main usage: decides the path ----------
  {
    id: "usage",
    help: "Decides which parts matter most and the questions that follow.",
    text: "What will you mainly use this PC for?",
    type: "single",
    required: true,
    options: [
      { value: "gaming", label: "Gaming" },
      { value: "creative", label: "Content creation (video, 3D, design)" },
      { value: "work", label: "Programming & work" },
      { value: "ai", label: "AI & data science" },
    ],
  },

  // ---------- Gaming path ----------
  {
    id: "games",
    help: "Esports games run on much less than new AAA games.",
    text: "Which games do you play?",
    type: "multi",
    showIf: { usage: "gaming" },
    options: [
      { value: "valorant", label: "Valorant" },
      { value: "cs2", label: "Counter-Strike 2" },
      { value: "fortnite", label: "Fortnite" },
      { value: "apex", label: "Apex Legends" },
      { value: "warzone", label: "Call of Duty: Warzone" },
      { value: "league", label: "League of Legends" },
      { value: "minecraft", label: "Minecraft" },
      { value: "gta5", label: "GTA V" },
      { value: "cyberpunk", label: "Cyberpunk 2077" },
      { value: "rdr2", label: "Red Dead Redemption 2" },
      { value: "elden_ring", label: "Elden Ring" },
      { value: "flight_sim", label: "Microsoft Flight Simulator" },
      { value: "other", label: "Other / Not sure" },
    ],
  },
  {
    id: "resolution",
    help: "Decides how strong the graphics card must be.",
    text: "What resolution is your monitor?",
    type: "single",
    showIf: { usage: "gaming" },
    options: [
      { value: "1080p", label: "1080p (Full HD)" },
      { value: "1440p", label: "1440p (2K)" },
      { value: "4k", label: "4K" },
      UNSURE,
    ],
  },
  {
    id: "refresh_rate",
    help: "More frames per second need a faster CPU.",
    text: "What is your monitor's refresh rate?",
    type: "single",
    showIf: { usage: "gaming" },
    options: [
      { value: "60", label: "60Hz" },
      { value: "144", label: "144Hz" },
      { value: "240", label: "240Hz or more" },
      UNSURE,
    ],
  },
  {
    id: "graphics",
    help: "Ultra settings need a stronger graphics card than Low.",
    text: "Which graphics settings do you want?",
    type: "single",
    showIf: { usage: "gaming" },
    options: [
      { value: "low", label: "Low (max FPS)" },
      { value: "high", label: "High" },
      { value: "ultra", label: "Ultra (best visuals)" },
      UNSURE,
    ],
  },
  {
    id: "ray_tracing",
    text: "Is ray tracing important to you?",
    type: "single",
    showIf: { usage: "gaming" },
    options: [...YES_NO, UNSURE],
  },
  {
    id: "vr",
    text: "Will you play VR games?",
    type: "single",
    showIf: { usage: "gaming" },
    options: YES_NO,
  },
  {
    id: "streaming",
    text: "Do you stream or record your gameplay?",
    type: "single",
    showIf: { usage: "gaming" },
    options: YES_NO,
  },

  // ---------- Content creation path ----------
  {
    id: "creative_type",
    help: "Video and 3D lean on different parts.",
    text: "What kind of work do you do?",
    type: "multi",
    showIf: { usage: "creative" },
    options: [
      { value: "video", label: "Video editing" },
      { value: "3d", label: "3D modeling & rendering" },
      { value: "design", label: "Graphic design & photo editing" },
      { value: "motion", label: "Motion graphics" },
      { value: "audio", label: "Music & audio production" },
    ],
  },
  {
    id: "creative_apps",
    help: "Some programs use the graphics card, others the CPU cores.",
    text: "Which programs do you use?",
    type: "multi",
    showIf: { usage: "creative" },
    options: [
      { value: "premiere", label: "Adobe Premiere Pro" },
      { value: "davinci", label: "DaVinci Resolve" },
      { value: "after_effects", label: "Adobe After Effects" },
      { value: "blender", label: "Blender" },
      { value: "maya", label: "Autodesk Maya" },
      { value: "cinema4d", label: "Cinema 4D" },
      { value: "unreal", label: "Unreal Engine" },
      { value: "photoshop", label: "Adobe Photoshop" },
      { value: "illustrator", label: "Adobe Illustrator" },
      { value: "fl_studio", label: "FL Studio" },
      { value: "ableton", label: "Ableton Live" },
      { value: "other", label: "Other / Not sure" },
    ],
  },
  {
    id: "video_resolution",
    text: "What resolution do you edit?",
    type: "single",
    showIf: { usage: "creative", creative_type: "video" },
    options: [
      { value: "1080p", label: "1080p" },
      { value: "4k", label: "4K" },
      { value: "6k", label: "6K or more" },
      UNSURE,
    ],
  },
  {
    id: "render_engine",
    help: "GPU renderers need a strong NVIDIA card, CPU renderers need many cores.",
    text: "Do you render on the GPU or the CPU?",
    type: "single",
    showIf: { usage: "creative", creative_type: "3d" },
    options: [
      { value: "gpu", label: "GPU (Cycles, Redshift, Octane)" },
      { value: "cpu", label: "CPU (Arnold, V-Ray CPU)" },
      UNSURE,
    ],
  },
  {
    id: "project_size",
    text: "How big are your projects?",
    type: "single",
    showIf: { usage: "creative" },
    options: [
      { value: "small", label: "Small (short clips, simple scenes)" },
      { value: "medium", label: "Medium" },
      { value: "large", label: "Large (long timelines, heavy scenes)" },
      UNSURE,
    ],
  },

  // ---------- Programming & work path ----------
  {
    id: "work_type",
    help: "Office work needs no graphics card; compiling and VMs need cores and RAM.",
    text: "What kind of work do you do?",
    type: "multi",
    showIf: { usage: "work" },
    options: [
      { value: "office", label: "Office & browsing" },
      { value: "web", label: "Web development" },
      { value: "mobile", label: "Mobile development" },
      { value: "gamedev", label: "Game development" },
      { value: "devops", label: "DevOps & servers" },
    ],
  },
  {
    id: "heavy_compile",
    help: "Compiling scales with CPU cores.",
    text: "Do you compile large projects (C++, Rust, big codebases)?",
    type: "single",
    showIf: { usage: "work" },
    options: [...YES_NO, UNSURE],
  },
  {
    id: "containers",
    text: "How many Docker containers or virtual machines do you run at once?",
    type: "single",
    showIf: { usage: "work" },
    options: [
      { value: "none", label: "None" },
      { value: "few", label: "A few" },
      { value: "many", label: "Many" },
    ],
  },
  {
    id: "emulators",
    text: "Do you use Android or iOS emulators?",
    type: "single",
    showIf: { usage: "work", work_type: "mobile" },
    options: YES_NO,
  },
  {
    id: "monitors",
    text: "How many monitors will you connect?",
    type: "single",
    showIf: { usage: "work" },
    options: [
      { value: "1", label: "1" },
      { value: "2", label: "2" },
      { value: "3", label: "3 or more" },
    ],
  },

  // ---------- AI & data science path ----------
  {
    id: "ai_task",
    help: "Running and training models depend on the graphics card and its memory.",
    text: "What will you do?",
    type: "multi",
    showIf: { usage: "ai" },
    options: [
      { value: "inference", label: "Run AI models locally (LLMs, Stable Diffusion)" },
      { value: "training", label: "Train or fine-tune models" },
      { value: "data_science", label: "Data analysis & classic machine learning" },
    ],
  },
  {
    id: "model_size",
    help: "Bigger models need more graphics memory (VRAM).",
    text: "How large are the models you want to run?",
    type: "single",
    showIf: { usage: "ai" },
    options: [
      { value: "small", label: "Small (up to 7B parameters)" },
      { value: "medium", label: "Medium (13B to 30B)" },
      { value: "large", label: "Large (70B or more)" },
      UNSURE,
    ],
  },
  {
    id: "dataset_size",
    text: "How big is the data you work with?",
    type: "single",
    showIf: { usage: "ai" },
    options: [
      { value: "small", label: "Small (fits in memory easily)" },
      { value: "large", label: "Large (tens of GB or more)" },
      UNSURE,
    ],
  },

  // ---------- Gaming on the side (non-gaming paths) ----------
  {
    id: "side_gaming",
    help: "Adds a graphics card strong enough for those games.",
    text: "Will you also play games on this PC?",
    type: "single",
    showIf: { usage: ["creative", "work", "ai"] },
    options: [
      { value: "none", label: "No" },
      { value: "light", label: "Light games (Valorant, LoL, Minecraft)" },
      { value: "heavy", label: "Demanding games (Cyberpunk, Warzone)" },
    ],
  },

  // ---------- Common questions ----------
  {
    id: "budget",
    help: "The best build stays within it; we may show one a bit above if it is clearly better.",
    text: "What is your budget (JOD)?",
    type: "number",
    required: true,
    min: 400,
    max: 10000,
    step: 50,
  },
  {
    id: "budget_flex",
    help: "Decides whether we show a stronger build slightly above your budget.",
    text: "How flexible is your budget?",
    type: "single",
    options: [
      { value: "strict", label: "Strict: not a dinar more" },
      { value: "slight", label: "I can go a little over" },
      { value: "flexible", label: "Flexible if it's worth it" },
    ],
  },
  {
    id: "cpu_brand",
    text: "Do you prefer a CPU brand?",
    type: "single",
    options: [
      { value: "amd", label: "AMD" },
      { value: "intel", label: "Intel" },
      { value: "any", label: "No preference" },
    ],
  },
  {
    id: "gpu_brand",
    text: "Do you prefer a graphics card brand?",
    type: "single",
    options: [
      { value: "nvidia", label: "NVIDIA" },
      { value: "amd", label: "AMD" },
      { value: "any", label: "No preference" },
    ],
  },
  {
    id: "storage",
    text: "How much storage do you need?",
    type: "single",
    options: [
      { value: "512", label: "512GB" },
      { value: "1000", label: "1TB" },
      { value: "2000", label: "2TB" },
      { value: "4000", label: "4TB or more" },
      UNSURE,
    ],
  },
  {
    // Answer: { slot: productId }, e.g. { gpu: "<id>" }. The user picks the exact part
    // from the store, so the engine can check it like any other part.
    // A part that is not in the store is simply not sent: the engine picks one.
    id: "owned_parts",
    help: "Pick them from the store: we build around them and don't charge for them.",
    text: "Do you already have any of these parts?",
    type: "parts",
    options: [
      { value: "cpu", label: "Processor (CPU)" },
      { value: "motherboard", label: "Motherboard" },
      { value: "ram", label: "Memory (RAM)" },
      { value: "case", label: "Case" },
      { value: "gpu", label: "Graphics card" },
      { value: "storage", label: "Storage" },
      { value: "psu", label: "Power supply" },
      { value: "cooler", label: "CPU cooler" },
    ],
  },
  {
    id: "quiet",
    group: "extra",
    text: "Is a quiet PC important to you?",
    type: "single",
    options: YES_NO,
  },
  {
    id: "upgrade",
    group: "extra",
    text: "Do you plan to upgrade this PC later?",
    type: "single",
    options: YES_NO,
  },
  {
    id: "color",
    group: "extra",
    text: "Which color do you prefer?",
    type: "single",
    options: [
      { value: "black", label: "Black" },
      { value: "white", label: "White" },
      { value: "any", label: "No preference" },
    ],
  },
  {
    id: "rgb",
    group: "extra",
    text: "Do you want RGB lighting?",
    type: "single",
    options: [...YES_NO, { value: "any", label: "No preference" }],
  },
  {
    id: "wifi",
    group: "extra",
    text: "Do you need built-in Wi-Fi?",
    type: "single",
    options: YES_NO,
  },
  {
    id: "size",
    group: "extra",
    text: "What size should the PC be?",
    type: "single",
    options: [
      { value: "standard", label: "Standard tower" },
      { value: "compact", label: "Compact (small form factor)" },
    ],
  },
];
