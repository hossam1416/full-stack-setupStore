// The PC builder's 8 slots, in the order a PC is usually put together
// (the CPU decides the motherboard, the motherboard decides the RAM...).
// Same keys as the backend's BUILDER_SLOTS (backend/utils/builderSlots.js): a fixed list
// the builder engine is written for, not catalog data.
export const BUILDER_SLOTS = [
  { key: "cpu", label: "CPU" },
  { key: "motherboard", label: "Motherboard" },
  { key: "ram", label: "Memory" },
  { key: "gpu", label: "Graphics" },
  { key: "cooler", label: "Cooler" },
  { key: "storage", label: "Storage" },
  { key: "psu", label: "Power supply" },
  { key: "case", label: "Case" },
];
