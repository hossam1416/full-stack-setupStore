// Specs the PC builder engine reads (compatibility checks and recommendations).
// When a category is linked to a builder slot, any spec missing from its list
// is added automatically (see the Category model).
// Options are only a starting point: the admin can add more later (e.g. a new socket).
// Spec names cannot contain "." (they become MongoDB paths), hence "M2 Slots".

const YES_NO = ["Yes", "No"];
const COLORS = ["Black", "White", "Other"];
const SOCKETS = ["AM4", "AM5", "LGA1700", "LGA1851"];
const MEMORY = ["DDR4", "DDR5"];
const FORM_FACTORS = ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"];
const PSU_FORM_FACTORS = ["ATX", "SFX"];
// Entry chipsets (A520, A620, H610) are not paired with power-hungry CPUs (see recommender.js)
const CHIPSETS = [
  "A520", "B550", "X570",
  "A620", "B650", "B650E", "X670E", "B850", "X870", "X870E",
  "H610", "B760", "Z790",
  "B860", "Z890",
];

// The scores are absolute, so a need can be written as a number ("1440p High needs 16,000"):
//   CPU "Performance Score": multi-core, Cinebench R23 multi-core points
//   CPU "Gaming Score":      gaming speed, the fastest gaming CPU (Ryzen 7 9800X3D) = 100
//   GPU "Performance Score": gaming speed on a 3DMark Time Spy (graphics) scale, RTX 4060 = 10,600
// Without them the score is estimated from the other specs, which is rough.

export const BUILDER_SPECS = {
  cpu: [
    { name: "Socket", type: "select", options: SOCKETS },
    { name: "Cores", type: "number", compare: "higher" },
    { name: "Threads", type: "number", compare: "higher" },
    { name: "Boost Clock", type: "number", unit: "GHz", compare: "higher" },
    // TDP on the box; Max Power = what it really draws at full load (AMD PPT / Intel PL2)
    { name: "Power Consumption", type: "number", unit: "W", compare: "lower" },
    { name: "Max Power", type: "number", unit: "W", compare: "lower" },
    { name: "Integrated Graphics", type: "select", options: YES_NO },
    { name: "Performance Score", type: "number", compare: "higher" },
    { name: "Gaming Score", type: "number", compare: "higher" },
  ],
  gpu: [
    // The product brand is usually the board maker (ASUS, MSI...), so the chip maker gets its own spec
    { name: "Chipset", type: "select", options: ["NVIDIA", "AMD", "Intel"] },
    { name: "VRAM", type: "number", unit: "GB", compare: "higher" },
    { name: "Boost Clock", type: "number", unit: "MHz", compare: "higher" },
    { name: "Power Consumption", type: "number", unit: "W", compare: "lower" },
    { name: "Length", type: "number", unit: "mm" },
    { name: "Display Outputs", type: "number", compare: "higher" },
    { name: "Performance Score", type: "number", compare: "higher" },
    // The PSU the card maker asks for (it covers short power spikes)
    { name: "Recommended PSU", type: "number", unit: "W" },
    { name: "Color", type: "select", options: COLORS },
    { name: "RGB", type: "select", options: YES_NO },
  ],
  motherboard: [
    { name: "Socket", type: "select", options: SOCKETS },
    { name: "Chipset", type: "select", options: CHIPSETS },
    { name: "Memory Type", type: "select", options: MEMORY },
    { name: "Form Factor", type: "select", options: FORM_FACTORS },
    { name: "M2 Slots", type: "number", compare: "higher" },
    { name: "WiFi", type: "select", options: YES_NO },
  ],
  ram: [
    { name: "Type", type: "select", options: MEMORY },
    { name: "Capacity", type: "number", unit: "GB", compare: "higher" },
    { name: "Speed", type: "number", unit: "MHz", compare: "higher" },
    { name: "Color", type: "select", options: COLORS },
    { name: "RGB", type: "select", options: YES_NO },
  ],
  storage: [
    { name: "Type", type: "select", options: ["SSD", "HDD"] },
    { name: "Interface", type: "select", options: ["SATA", "NVMe"] },
    { name: "Capacity", type: "number", unit: "GB", compare: "higher" },
    { name: "Read Speed", type: "number", unit: "MB/s", compare: "higher" },
  ],
  psu: [
    { name: "Wattage", type: "number", unit: "W", compare: "higher" },
    { name: "Form Factor", type: "select", options: PSU_FORM_FACTORS },
    {
      name: "Efficiency",
      type: "select",
      options: [
        "80+ White",
        "80+ Bronze",
        "80+ Gold",
        "80+ Platinum",
        "80+ Titanium",
      ],
    },
  ],
  case: [
    {
      name: "Supported Form Factors",
      type: "multiselect",
      options: FORM_FACTORS,
    },
    { name: "Max GPU Length", type: "number", unit: "mm", compare: "higher" },
    { name: "Max Cooler Height", type: "number", unit: "mm", compare: "higher" },
    { name: "PSU Form Factor", type: "multiselect", options: PSU_FORM_FACTORS },
    // Largest liquid cooler radiator the case can mount (0 = none)
    { name: "Max Radiator Size", type: "number", unit: "mm", compare: "higher" },
    { name: "Color", type: "select", options: COLORS },
    { name: "RGB", type: "select", options: YES_NO },
  ],
  cooler: [
    { name: "Type", type: "select", options: ["Air", "Liquid"] },
    { name: "Socket Support", type: "multiselect", options: SOCKETS },
    { name: "Max TDP", type: "number", unit: "W", compare: "higher" },
    { name: "Height", type: "number", unit: "mm" },
    // Liquid coolers only, e.g. 240 or 360
    { name: "Radiator Size", type: "number", unit: "mm" },
    { name: "Noise Level", type: "number", unit: "dBA", compare: "lower" },
    { name: "Color", type: "select", options: COLORS },
    { name: "RGB", type: "select", options: YES_NO },
  ],
};
