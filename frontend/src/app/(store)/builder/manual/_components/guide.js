// texts and tips of the manual builder

const spec = (product, name) => product?.specs?.[name];
const cpuDraw = (cpu) => spec(cpu, "Max Power") ?? spec(cpu, "Power Consumption");

export const SLOT_GUIDE = {
  motherboard: {
    what: "Everything plugs into the motherboard. It decides which CPUs (socket) and which memory (DDR4 or DDR5) you can use, and how big the case must be.",
    tip: "Start here: once the board is chosen, the next steps only show parts that fit it.",
  },
  cpu: {
    what: "The processor runs everything. Its socket must match the motherboard.",
    tip: "For gaming, clock speed matters more than many cores. For editing and 3D, more cores help.",
  },
  cooler: {
    what: "Keeps the CPU cool. It must fit the CPU socket and handle its heat (TDP).",
    tip: "A cooler rated well above the CPU's power runs quieter, because its fans can spin slower.",
  },
  ram: {
    what: "Memory for the programs that are open. Its type must match the motherboard.",
    tip: "Two sticks (a 2×16GB kit) are faster than one big stick: they work in dual channel.",
  },
  storage: {
    what: "Where Windows, games and files are kept.",
    tip: "An NVMe drive in an M.2 slot is several times faster than a SATA drive.",
  },
  gpu: {
    what: "The graphics card draws the picture: games, 3D and video editing depend on it.",
    tip: "Check its length: long cards need a case with enough room.",
  },
  psu: {
    what: "The power supply feeds every part.",
    tip: "Leave 20 to 30% above what the build uses: the PSU stays cooler and quieter, and there's room to upgrade.",
  },
  case: {
    what: "Holds everything. It must take the board size, the graphics card length and the cooler.",
    tip: "Front fans that pull air in and a rear fan that pushes it out keep every part cool.",
  },
};

// what this part must match, like "Socket AM5"
export function requirementsFor(slot, parts, check) {
  const { motherboard: board, cpu, cooler, gpu, ram } = parts;
  const pcCase = parts.case;
  const list = [];
  const add = (condition, text) => condition && list.push(text);

  switch (slot) {
    case "motherboard":
      add(spec(cpu, "Socket"), `Socket ${spec(cpu, "Socket")}`);
      add(spec(ram, "Type"), spec(ram, "Type"));
      add(spec(pcCase, "Supported Form Factors"), "Fits your case");
      break;
    case "cpu":
      add(spec(board, "Socket"), `Socket ${spec(board, "Socket")}`);
      break;
    case "cooler":
      add(spec(cpu, "Socket"), `Socket ${spec(cpu, "Socket")}`);
      add(cpuDraw(cpu), `≥ ${cpuDraw(cpu)}W TDP`);
      add(spec(pcCase, "Max Cooler Height"), `≤ ${spec(pcCase, "Max Cooler Height")}mm tall`);
      break;
    case "ram":
      add(spec(board, "Memory Type"), spec(board, "Memory Type"));
      break;
    case "storage":
      if (board)
        list.push(spec(board, "M2 Slots") >= 1 ? "NVMe or SATA" : "SATA only (no M.2 slot)");
      break;
    case "gpu":
      add(spec(pcCase, "Max GPU Length"), `≤ ${spec(pcCase, "Max GPU Length")}mm long`);
      break;
    case "psu":
      add(check?.recommendedWattage > 0, `≥ ${check?.recommendedWattage}W`);
      add(
        spec(pcCase, "PSU Form Factor")?.length,
        `${spec(pcCase, "PSU Form Factor")?.join(" / ")} size`,
      );
      break;
    case "case":
      add(spec(board, "Form Factor"), `${spec(board, "Form Factor")} board`);
      add(spec(gpu, "Length"), `GPU ${spec(gpu, "Length")}mm`);
      if (String(spec(cooler, "Type")).toLowerCase() === "liquid") {
        add(spec(cooler, "Radiator Size"), `${spec(cooler, "Radiator Size")}mm radiator`);
      } else {
        add(spec(cooler, "Height"), `Cooler ${spec(cooler, "Height")}mm`);
      }
      break;
  }

  return list;
}

export function tipsFor(parts, check) {
  const { motherboard: board, cpu, cooler, ram, storage, gpu, psu } = parts;
  const tips = [];
  const add = (condition, text, slot) => condition && tips.push({ text, slot });
  const igpu = String(spec(cpu, "Integrated Graphics")).toLowerCase();

  add(
    cpu && !gpu && igpu === "no",
    "This CPU has no built-in graphics: you'll need a graphics card.",
    "gpu",
  );
  add(
    cpu && !gpu && igpu === "yes",
    "This CPU has built-in graphics: a graphics card is only needed for games and 3D.",
    "gpu",
  );
  add(
    board && String(spec(board, "WiFi")).toLowerCase() === "no",
    "This motherboard has no Wi-Fi: use a network cable or a Wi-Fi adapter.",
    "motherboard",
  );
  add(
    ram && spec(ram, "Capacity") < 16,
    "16GB of RAM is the comfortable minimum today, especially for games.",
    "ram",
  );
  add(
    storage &&
      String(spec(storage, "Interface")).toLowerCase() === "sata" &&
      spec(board, "M2 Slots") >= 1,
    "Your motherboard has an M.2 slot: an NVMe drive would load much faster.",
    "storage",
  );
  add(
    psu &&
      check?.recommendedWattage > 0 &&
      spec(psu, "Wattage") >= check.estimatedPower &&
      spec(psu, "Wattage") < check.recommendedWattage,
    `This power supply is enough, but ${check?.recommendedWattage}W or more would leave headroom.`,
    "psu",
  );
  add(
    !parts.case && String(spec(cooler, "Type")).toLowerCase() === "liquid",
    `Liquid cooler: pick a case that can mount a ${spec(cooler, "Radiator Size") ?? 240}mm radiator.`,
    "case",
  );

  return tips;
}

// the step to open for each problem
export const FIX_SLOT = {
  "CPU & Motherboard": "cpu",
  "RAM & Motherboard": "ram",
  "CPU & Cooler": "cooler",
  "Cooler & CPU Power": "cooler",
  "Motherboard & Case": "case",
  "GPU & Case": "case",
  "Cooler & Case": "case",
  "Storage & Motherboard": "storage",
  "Graphics Output": "gpu",
  "PSU Power": "psu",
  "PSU & Case": "psu",
};
