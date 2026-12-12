// Compatibility rules of the PC builder, used by the "check compatibility" endpoint
// and by the recommendation engine.
// Input: { cpu, motherboard, ram, gpu, storage, psu, case, cooler } (products, any may be missing)

// Rest of the system (fans, drives, USB devices) on top of the parts' own consumption
const BASE_POWER = 50;
// Recommended PSU headroom over the estimated draw
const PSU_HEADROOM = 1.3;

// The spec names are exact: a category linked to a slot always has them (see builderSpecs.js)
export const getSpec = (product, name) => product?.specs?.[name];

// Spec as a number, or undefined when missing
export const getNumber = (product, name) => {
  const n = parseFloat(getSpec(product, name));
  return Number.isFinite(n) ? n : undefined;
};

// Multiselect spec as a lowercase list: ["AM4", "AM5"] -> ["am4", "am5"]
export const getList = (product, name) => {
  const value = getSpec(product, name);
  return Array.isArray(value) ? value.map((v) => String(v).toLowerCase()) : [];
};

const normalize = (value) => String(value ?? "").trim().toLowerCase();

// What a part really draws at full load: a CPU's "Max Power" (PPT / PL2) when known,
// else its TDP ("Power Consumption"). For a GPU the two are the same number.
export const drawOf = (product) =>
  getNumber(product, "Max Power") ?? getNumber(product, "Power Consumption");

export const runChecks = (parts) => {
  const { cpu, motherboard, ram, gpu, storage, psu, cooler } = parts;
  const pcCase = parts.case; // "case" can't be a variable name in JavaScript
  const checks = [];

  const add = (pair, compatible, okReason, badReason) =>
    checks.push({ pair, compatible, reason: compatible ? okReason : badReason });

  // CPU & Motherboard: same socket
  if (cpu && motherboard) {
    const cpuSocket = getSpec(cpu, "Socket");
    const boardSocket = getSpec(motherboard, "Socket");

    if (cpuSocket && boardSocket) {
      add(
        "CPU & Motherboard",
        normalize(cpuSocket) === normalize(boardSocket),
        "Sockets match",
        `CPU socket (${cpuSocket}) does not match Motherboard socket (${boardSocket})`,
      );
    }
  }

  // RAM & Motherboard: same memory type
  if (ram && motherboard) {
    const ramType = getSpec(ram, "Type");
    const boardRamType = getSpec(motherboard, "Memory Type");

    if (ramType && boardRamType) {
      add(
        "RAM & Motherboard",
        normalize(ramType) === normalize(boardRamType),
        "Memory types match",
        `RAM type (${ramType}) does not match Motherboard supported type (${boardRamType})`,
      );
    }
  }

  if (cpu && cooler) {
    // Cooler must support the CPU socket
    const cpuSocket = getSpec(cpu, "Socket");
    const supported = getList(cooler, "Socket Support");

    if (cpuSocket && supported.length) {
      add(
        "CPU & Cooler",
        supported.includes(normalize(cpuSocket)),
        "Cooler supports the CPU socket",
        `Cooler does not support the CPU socket (${cpuSocket})`,
      );
    }

    // Cooler must handle the CPU heat at full load
    const cpuPower = drawOf(cpu);
    const maxTdp = getNumber(cooler, "Max TDP");

    if (cpuPower !== undefined && maxTdp !== undefined) {
      add(
        "Cooler & CPU Power",
        maxTdp >= cpuPower,
        `Cooler (${maxTdp}W) can handle the CPU (${cpuPower}W)`,
        `Cooler (${maxTdp}W) is too weak for the CPU (${cpuPower}W)`,
      );
    }
  }

  if (pcCase) {
    // Motherboard size must fit the case
    const formFactor = getSpec(motherboard, "Form Factor");
    const supported = getList(pcCase, "Supported Form Factors");

    if (motherboard && formFactor && supported.length) {
      add(
        "Motherboard & Case",
        supported.includes(normalize(formFactor)),
        `Case supports ${formFactor} motherboards`,
        `Case does not support ${formFactor} motherboards`,
      );
    }

    // Graphics card must fit inside the case
    const gpuLength = getNumber(gpu, "Length");
    const maxGpuLength = getNumber(pcCase, "Max GPU Length");

    if (gpu && gpuLength !== undefined && maxGpuLength !== undefined) {
      add(
        "GPU & Case",
        gpuLength <= maxGpuLength,
        `GPU (${gpuLength}mm) fits the case (max ${maxGpuLength}mm)`,
        `GPU (${gpuLength}mm) is too long for the case (max ${maxGpuLength}mm)`,
      );
    }

    // Air cooler must fit under the side panel (liquid coolers use a radiator instead)
    const coolerHeight = getNumber(cooler, "Height");
    const maxCoolerHeight = getNumber(pcCase, "Max Cooler Height");

    if (
      cooler &&
      normalize(getSpec(cooler, "Type")) === "air" &&
      coolerHeight !== undefined &&
      maxCoolerHeight !== undefined
    ) {
      add(
        "Cooler & Case",
        coolerHeight <= maxCoolerHeight,
        `Cooler (${coolerHeight}mm) fits the case (max ${maxCoolerHeight}mm)`,
        `Cooler (${coolerHeight}mm) is too tall for the case (max ${maxCoolerHeight}mm)`,
      );
    }
  }

  // Liquid cooler radiator must have a place in the case
  if (pcCase && cooler && normalize(getSpec(cooler, "Type")) === "liquid") {
    const radiator = getNumber(cooler, "Radiator Size");
    const maxRadiator = getNumber(pcCase, "Max Radiator Size");

    if (radiator !== undefined && maxRadiator !== undefined) {
      add(
        "Cooler & Case",
        radiator <= maxRadiator,
        `Case can mount the ${radiator}mm radiator`,
        `Case cannot mount a ${radiator}mm radiator (max ${maxRadiator}mm)`,
      );
    }
  }

  // NVMe drive needs an M.2 slot on the motherboard
  if (storage && motherboard && normalize(getSpec(storage, "Interface")) === "nvme") {
    const m2Slots = getNumber(motherboard, "M2 Slots");

    if (m2Slots !== undefined) {
      add(
        "Storage & Motherboard",
        m2Slots >= 1,
        "Motherboard has an M.2 slot for the NVMe drive",
        "Motherboard has no M.2 slot for the NVMe drive",
      );
    }
  }

  // Without a graphics card, the CPU must have integrated graphics
  if (cpu && !gpu && normalize(getSpec(cpu, "Integrated Graphics")) === "no") {
    add(
      "Graphics Output",
      false,
      "",
      "This CPU has no integrated graphics: add a graphics card",
    );
  }

  // PSU size must fit the case (an ATX power supply doesn't go in an SFX-only case)
  const psuSize = getSpec(psu, "Form Factor");
  const casePsuSizes = getList(pcCase, "PSU Form Factor");
  if (psu && pcCase && psuSize && casePsuSizes.length) {
    add(
      "PSU & Case",
      casePsuSizes.includes(normalize(psuSize)),
      `Case takes ${psuSize} power supplies`,
      `Case does not take ${psuSize} power supplies (only ${casePsuSizes.join(", ").toUpperCase()})`,
    );
  }

  // Power: what the parts draw at full load + BASE_POWER for the rest of the system
  const partsPower = Object.values(parts)
    .filter(Boolean)
    .reduce((sum, p) => sum + (drawOf(p) ?? 0), 0);

  const estimatedPower = partsPower > 0 ? partsPower + BASE_POWER : 0;
  // Headroom over the draw, rounded up to the next 50W like real PSU sizes,
  // and never below what the graphics card maker asks for (it covers power spikes)
  const recommendedWattage = Math.max(
    Math.ceil((estimatedPower * PSU_HEADROOM) / 50) * 50,
    getNumber(gpu, "Recommended PSU") ?? 0,
  );

  const psuWattage = getNumber(psu, "Wattage");
  if (psu && psuWattage !== undefined && estimatedPower > 0) {
    add(
      "PSU Power",
      psuWattage >= estimatedPower,
      `PSU (${psuWattage}W) is sufficient for estimated draw (${estimatedPower}W)`,
      `PSU (${psuWattage}W) is insufficient for estimated draw (${estimatedPower}W)`,
    );
  }

  return {
    overallCompatible: checks.every((c) => c.compatible), // nothing to check = nothing wrong
    estimatedPower,
    recommendedWattage,
    checks,
  };
};

// For the builder's part lists: the problems `candidate` would cause in `slot`.
// Compares the checks without it and with it, so problems that already exist
// between other parts don't count. "Graphics Output" is about the whole build
// (add a graphics card), not about one part, so it is left out.
export const issuesWith = (parts, slot, candidate) => {
  const problems = (build) =>
    runChecks(build)
      .checks.filter((c) => !c.compatible && c.pair !== "Graphics Output")
      .map((c) => c.reason);

  const before = new Set(problems({ ...parts, [slot]: undefined }));
  return problems({ ...parts, [slot]: candidate }).filter((reason) => !before.has(reason));
};
