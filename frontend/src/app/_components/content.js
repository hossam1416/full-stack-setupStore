// The landing page's wording in one place. Components only handle layout.
// (Page copy, not store data: products, sections and categories come from the API.)

export const HERO = {
  tag: "PC parts / Prebuilt PCs / Setup furniture",
  title: "Build it right.",
  subtitle:
    "Every product on setup-store comes with its full specs. Pick your own parts and we check that they fit and work together, or tell us your budget and we put the build together for you.",
};

// The example build in the hero readout. Real parts, real specs.
export const EXAMPLE_BUILD = {
  parts: [
    { slot: "CPU", name: "Ryzen 7 7800X3D", spec: "AM5" },
    { slot: "Board", name: "B650 ATX", spec: "AM5 · DDR5" },
    { slot: "RAM", name: "32 GB (2×16)", spec: "DDR5-6000" },
    { slot: "GPU", name: "RTX 4070 SUPER", spec: "12 GB" },
    { slot: "PSU", name: "750 W", spec: "80+ Gold" },
  ],
  power: "≈ 420 W",
};

export const CATALOG = {
  label: "Catalog",
  title: "What we sell",
};

export const BUILDER = {
  label: "PC Builder",
  title: "Pick the parts yourself, or let us pick them.",
  modes: [
    {
      code: "Mode A",
      title: "Build it yourself",
      text: "Choose a CPU, motherboard, memory and the rest. Every pick is checked against the others: socket, memory type, case clearance and power draw.",
      preview: "checks",
    },
    {
      code: "Mode B",
      title: "Get a recommendation",
      text: "Answer a few questions about what you'll run and what you can spend. You get three builds, each with a reason for every part.",
      preview: "tiers",
    },
  ],
};

// Shown in the Mode A preview (a few of the builder's 11 checks)
export const COMPATIBILITY_CHECKS = [
  "CPU ↔ motherboard socket",
  "RAM ↔ motherboard memory type",
  "GPU length ↔ case",
  "Total power ↔ PSU wattage",
];

export const RECOMMENDATION_TIERS = [
  { label: "Budget", note: "cheaper" },
  { label: "Best match", note: "in budget", featured: true },
  { label: "Premium", note: "stronger" },
];

export const COMPARE = {
  label: "Compare",
  title: "Side by side, spec by spec.",
  subtitle:
    "Put up to four products from the same category next to each other. The better value in every row is marked for you.",
  // Real public specs; `better` = index of the better value
  example: {
    products: ["Ryzen 7 7800X3D", "Core i7-14700K"],
    rows: [
      { spec: "Cores", values: ["8", "20"], better: 1 },
      { spec: "Threads", values: ["16", "28"], better: 1 },
      { spec: "Boost clock", values: ["5.0 GHz", "5.6 GHz"], better: 1 },
      { spec: "Base power", values: ["120 W", "125 W"], better: 0 },
    ],
  },
};

export const BEST_SELLERS = {
  label: "Best sellers",
  title: "Selling right now",
};

export const FINAL_CTA = {
  title: "Start your build.",
  text: "A free account lets you shop, save builds, compare parts and track your orders.",
};
