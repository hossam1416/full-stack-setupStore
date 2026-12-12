// The PC builder's 8 slots, in the order a PC is really put together:
// the motherboard first (it decides the CPU socket and the memory type), then what
// goes on it (CPU, cooler, RAM, M.2 drive, graphics card), then the power supply and the case.
// Same keys as the backend's BUILDER_SLOTS (backend/utils/builderSlots.js): a fixed list
// the builder engine is written for, not catalog data.
export const BUILDER_SLOTS = [
  { key: "motherboard", label: "Motherboard" },
  { key: "cpu", label: "CPU" },
  { key: "cooler", label: "Cooler" },
  { key: "ram", label: "Memory" },
  { key: "storage", label: "Storage" },
  { key: "gpu", label: "Graphics" },
  { key: "psu", label: "Power supply" },
  { key: "case", label: "Case" },
];
