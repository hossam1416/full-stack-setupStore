// watts for the fans, drives and USB
const BASE_POWER = 50;
// 30% extra
const PSU_HEADROOM = 1.3;

export const getSpec = (product, name) => product?.specs?.[name];

export const getNumber = (product, name) => {
  const n = parseFloat(getSpec(product, name));
  return Number.isFinite(n) ? n : undefined;
};

export const getList = (product, name) => {
  const value = getSpec(product, name);
  return Array.isArray(value) ? value.map((v) => String(v).toLowerCase()) : [];
};

const normalize = (value) => String(value ?? "").trim().toLowerCase();

// use the max power if we have it, or the TDP
export const drawOf = (product) =>
  getNumber(product, "Max Power") ?? getNumber(product, "Power Consumption");

export const runChecks = (parts) => {
  const { cpu, motherboard, ram, gpu, storage, psu, cooler } = parts;
  const pcCase = parts.case; // "case" is a reserved word in JS
  const checks = [];

  const add = (pair, compatible, okReason, badReason) =>
    checks.push({ pair, compatible, reason: compatible ? okReason : badReason });

  // CPU and motherboard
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

  // RAM and motherboard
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
    // cooler and CPU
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
    // motherboard and case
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

    // GPU and case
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

    // air cooler height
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

  // radiator size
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

  // NVMe needs an M.2 slot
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

  // no GPU, so the CPU must have graphics
  if (cpu && !gpu && normalize(getSpec(cpu, "Integrated Graphics")) === "no") {
    add(
      "Graphics Output",
      false,
      "",
      "This CPU has no integrated graphics: add a graphics card",
    );
  }

  // PSU and case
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

  // total power
  const partsPower = Object.values(parts)
    .filter(Boolean)
    .reduce((sum, p) => sum + (drawOf(p) ?? 0), 0);

  const estimatedPower = partsPower > 0 ? partsPower + BASE_POWER : 0;
  // round up to 50W, and not less than what the GPU needs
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
    overallCompatible: checks.every((c) => c.compatible),
    estimatedPower,
    recommendedWattage,
    checks,
  };
};

// checks the build with and without the part, so we only return the new problems
export const issuesWith = (parts, slot, candidate) => {
  const problems = (build) =>
    runChecks(build)
      .checks.filter((c) => !c.compatible && c.pair !== "Graphics Output")
      .map((c) => c.reason);

  const before = new Set(problems({ ...parts, [slot]: undefined }));
  return problems({ ...parts, [slot]: candidate }).filter((reason) => !before.has(reason));
};
