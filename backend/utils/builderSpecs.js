// the specs that the builder reads, added to the category by its model

const YES_NO = ["Yes", "No"];
const COLORS = ["Black", "White", "Other"];
const SOCKETS = ["AM4", "AM5", "LGA1700", "LGA1851"];
const MEMORY = ["DDR4", "DDR5"];
const FORM_FACTORS = ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"];
const PSU_FORM_FACTORS = ["ATX", "SFX"];
const CHIPSETS = [
  "A520", "B550", "X570",
  "A620", "B650", "B650E", "X670E", "B850", "X870", "X870E",
  "H610", "B760", "Z790",
  "B860", "Z890",
];

// scores are from benchmarks: Cinebench R23 and Time Spy

export const BUILDER_SPECS = {
  cpu: [
    { name: "Socket", type: "select", options: SOCKETS },
    { name: "Cores", type: "number", compare: "higher" },
    { name: "Threads", type: "number", compare: "higher" },
    { name: "Boost Clock", type: "number", unit: "GHz", compare: "higher" },
    // real power at full load, it's higher than the TDP
    { name: "Power Consumption", type: "number", unit: "W", compare: "lower" },
    { name: "Max Power", type: "number", unit: "W", compare: "lower" },
    { name: "Integrated Graphics", type: "select", options: YES_NO },
    { name: "Performance Score", type: "number", compare: "higher" },
    { name: "Gaming Score", type: "number", compare: "higher" },
  ],
  gpu: [
    { name: "Chipset", type: "select", options: ["NVIDIA", "AMD", "Intel"] },
    { name: "VRAM", type: "number", unit: "GB", compare: "higher" },
    { name: "Boost Clock", type: "number", unit: "MHz", compare: "higher" },
    { name: "Power Consumption", type: "number", unit: "W", compare: "lower" },
    { name: "Length", type: "number", unit: "mm" },
    { name: "Display Outputs", type: "number", compare: "higher" },
    { name: "Performance Score", type: "number", compare: "higher" },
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
    { name: "Max Radiator Size", type: "number", unit: "mm", compare: "higher" },
    { name: "Color", type: "select", options: COLORS },
    { name: "RGB", type: "select", options: YES_NO },
  ],
  cooler: [
    { name: "Type", type: "select", options: ["Air", "Liquid"] },
    { name: "Socket Support", type: "multiselect", options: SOCKETS },
    { name: "Max TDP", type: "number", unit: "W", compare: "higher" },
    { name: "Height", type: "number", unit: "mm" },
    { name: "Radiator Size", type: "number", unit: "mm" },
    { name: "Noise Level", type: "number", unit: "dBA", compare: "lower" },
    { name: "Color", type: "select", options: COLORS },
    { name: "RGB", type: "select", options: YES_NO },
  ],
};
