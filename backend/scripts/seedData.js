// Demo data for `npm run seed` (see seed.js). Not used by the API itself:
// once seeded it is ordinary data the admin can edit or delete.
// The store sells in Jordanian dinars (JOD). Prices below are written in USD, so they're easy to
// check against real listings, and converted to JOD when the product is created.
// Specs of PC parts follow the builder spec names (utils/builderSpecs.js).
// Products have no images on purpose: the admin adds real product photos.

export const SECTIONS = [
  {
    name: "PC Parts",
    description: "Components to build or upgrade your PC.",
    image: "/sections/pc-parts.webp",
    order: 1,
  },
  {
    name: "Prebuilt PCs",
    description: "Ready-to-use PCs, assembled and tested.",
    image: "/sections/prebuilt-pcs.webp",
    order: 2,
  },
  {
    name: "Furniture",
    description: "Chairs and desks for long sessions.",
    image: "/sections/furniture.webp",
    order: 3,
  },
  {
    name: "Peripherals",
    description: "Mice, keyboards, headsets and monitors.",
    image: "",
    order: 4,
  },
];

const YES_NO = ["Yes", "No"];

// Builder categories get their specs added automatically from their builderSlot.
// Images are files in the frontend's public/ folder ("" = the tile shows an icon).
export const CATEGORIES = [
  { name: "Processors", section: "PC Parts", builderSlot: "cpu", description: "Desktop CPUs from AMD and Intel.", image: "/images/cpu.jpg" },
  { name: "Graphics Cards", section: "PC Parts", builderSlot: "gpu", description: "GPUs for gaming and creative work.", image: "/images/gpus.jpg" },
  { name: "Motherboards", section: "PC Parts", builderSlot: "motherboard", description: "AM4, AM5 and LGA1700 boards.", image: "/images/motherboard_4.jpg" },
  { name: "Memory", section: "PC Parts", builderSlot: "ram", description: "DDR4 and DDR5 RAM kits.", image: "/images/ram_1.jpg" },
  { name: "Storage", section: "PC Parts", builderSlot: "storage", description: "SATA and NVMe SSDs.", image: "/images/storage_2.jpg" },
  { name: "Power Supplies", section: "PC Parts", builderSlot: "psu", description: "80+ certified power supplies." },
  { name: "Cases", section: "PC Parts", builderSlot: "case", description: "From Mini-ITX to full ATX.", image: "/images/gaming pc setup rgb_3.jpg" },
  { name: "CPU Coolers", section: "PC Parts", builderSlot: "cooler", description: "Air coolers and AIO liquid coolers.", image: "/images/ram_3.jpg" },
  {
    name: "Gaming PCs",
    section: "Prebuilt PCs",
    description: "Prebuilt PCs tuned for gaming.",
    image: "/sections/prebuilt-pcs.webp",
    specifications: [
      { name: "CPU", type: "text" },
      { name: "GPU", type: "text" },
      { name: "RAM", type: "number", unit: "GB", compare: "higher" },
      { name: "Storage", type: "number", unit: "GB", compare: "higher" },
      { name: "Power Supply", type: "number", unit: "W" },
    ],
  },
  {
    name: "Workstations",
    section: "Prebuilt PCs",
    description: "Prebuilt PCs for editing, 3D and AI work.",
    image: "/images/gaming pc setup rgb_.jpg",
    specifications: [
      { name: "CPU", type: "text" },
      { name: "GPU", type: "text" },
      { name: "RAM", type: "number", unit: "GB", compare: "higher" },
      { name: "Storage", type: "number", unit: "GB", compare: "higher" },
      { name: "Power Supply", type: "number", unit: "W" },
    ],
  },
  {
    name: "Gaming Chairs",
    section: "Furniture",
    description: "Ergonomic chairs for long sessions.",
    specifications: [
      { name: "Material", type: "select", options: ["Fabric", "PU Leather", "Mesh"] },
      { name: "Max Load", type: "number", unit: "kg", compare: "higher" },
      { name: "Recline", type: "number", unit: "°", compare: "higher" },
      { name: "Color", type: "select", options: ["Black", "White", "Grey", "Other"] },
    ],
  },
  {
    name: "Desks",
    section: "Furniture",
    description: "Gaming and standing desks.",
    image: "/sections/furniture.webp",
    specifications: [
      { name: "Width", type: "number", unit: "cm", compare: "higher" },
      { name: "Depth", type: "number", unit: "cm", compare: "higher" },
      { name: "Height Adjustable", type: "select", options: YES_NO },
      { name: "Max Load", type: "number", unit: "kg", compare: "higher" },
      { name: "Color", type: "select", options: ["Black", "White", "Grey", "Other"] },
    ],
  },
  {
    name: "Mice",
    section: "Peripherals",
    description: "Gaming mice, wired and wireless.",
    specifications: [
      { name: "Connection", type: "select", options: ["Wired", "Wireless"] },
      { name: "DPI", type: "number", compare: "higher" },
      { name: "Weight", type: "number", unit: "g", compare: "lower" },
      { name: "Buttons", type: "number", compare: "higher" },
      { name: "RGB", type: "select", options: YES_NO },
    ],
  },
  {
    name: "Keyboards",
    section: "Peripherals",
    description: "Mechanical gaming keyboards.",
    specifications: [
      { name: "Layout", type: "select", options: ["Full-size", "TKL", "75%", "65%"] },
      { name: "Connection", type: "select", options: ["Wired", "Wireless"] },
      { name: "Switches", type: "text" },
      { name: "RGB", type: "select", options: YES_NO },
    ],
  },
  {
    name: "Headsets",
    section: "Peripherals",
    description: "Gaming headsets with microphones.",
    specifications: [
      { name: "Connection", type: "select", options: ["Wired", "Wireless"] },
      { name: "Surround Sound", type: "select", options: YES_NO },
      { name: "Weight", type: "number", unit: "g", compare: "lower" },
      { name: "Battery Life", type: "number", unit: "h", compare: "higher" },
    ],
  },
  {
    name: "Monitors",
    section: "Peripherals",
    description: "Gaming monitors from 1080p to 4K.",
    specifications: [
      { name: "Size", type: "number", unit: "inch", compare: "higher" },
      { name: "Resolution", type: "select", options: ["1080p", "1440p", "4K"] },
      { name: "Refresh Rate", type: "number", unit: "Hz", compare: "higher" },
      { name: "Panel", type: "select", options: ["IPS", "VA", "OLED", "TN"] },
      { name: "Response Time", type: "number", unit: "ms", compare: "lower" },
    ],
  },
];

// [name, brand, price in USD, stock, specs, description]
const USD_TO_JOD = 0.709;
const toJod = (usd) => Math.round(usd * USD_TO_JOD);

const p = (name, brand, usd, stock, specs, description) => ({
  name,
  brand,
  price: toJod(usd),
  stock,
  specs,
  description,
});

const ALL_SOCKETS = ["AM4", "AM5", "LGA1700", "LGA1851"];

// Performance numbers (approximate, from public benchmarks; the admin can correct them):
//   CPU "Performance Score" = Cinebench R23 multi-core, "Gaming Score" = gaming speed with
//   the Ryzen 7 9800X3D = 100, "Max Power" = real full-load draw (AMD PPT / Intel PL2).
//   GPU "Performance Score" = 3DMark Time Spy graphics scale (RTX 4060 = 10,600),
//   "Recommended PSU" = what the card maker asks for.
const cpu = (socket, cores, threads, clock, tdp, maxPower, igpu, multi, gaming) => ({
  Socket: socket,
  Cores: cores,
  Threads: threads,
  "Boost Clock": clock,
  "Power Consumption": tdp,
  "Max Power": maxPower,
  "Integrated Graphics": igpu,
  "Performance Score": multi,
  "Gaming Score": gaming,
});

const gpu = (chipset, vram, clock, power, length, outputs, score, psu, color = "Black", rgb = "No") => ({
  Chipset: chipset,
  VRAM: vram,
  "Boost Clock": clock,
  "Power Consumption": power,
  Length: length,
  "Display Outputs": outputs,
  "Performance Score": score,
  "Recommended PSU": psu,
  Color: color,
  RGB: rgb,
});

const board = (socket, chipset, memory, formFactor, m2, wifi) => ({
  Socket: socket,
  Chipset: chipset,
  "Memory Type": memory,
  "Form Factor": formFactor,
  "M2 Slots": m2,
  WiFi: wifi,
});

const pcCase = (formFactors, gpuLength, coolerHeight, radiator, color, rgb, psu = ["ATX"]) => ({
  "Supported Form Factors": formFactors,
  "Max GPU Length": gpuLength,
  "Max Cooler Height": coolerHeight,
  "Max Radiator Size": radiator,
  "PSU Form Factor": psu,
  Color: color,
  RGB: rgb,
});

const ATX_UP = ["ATX", "Micro-ATX", "Mini-ITX"];

export const PRODUCTS = {
  Processors: [
    // Budget (some with integrated graphics, for office PCs)
    p("Intel Core i3-12100", "Intel", 95, 20, cpu("LGA1700", 4, 8, 4.3, 60, 89, "Yes", 8500, 50), "4-core processor with integrated graphics, enough for office work and browsing."),
    p("AMD Ryzen 5 5600G", "AMD", 115, 18, cpu("AM4", 6, 12, 4.4, 65, 88, "Yes", 11000, 52), "6-core AM4 APU with Radeon graphics built in: a complete office PC without a graphics card."),
    p("AMD Ryzen 5 5600", "AMD", 110, 25, cpu("AM4", 6, 12, 4.4, 65, 76, "No", 11200, 58), "6-core AM4 processor, a great value pick for 1080p gaming."),
    p("Intel Core i5-12400F", "Intel", 120, 20, cpu("LGA1700", 6, 12, 4.4, 65, 117, "No", 12300, 60), "6-core LGA1700 processor, a budget favourite. Needs a graphics card."),
    p("Intel Core i5-12400", "Intel", 135, 15, cpu("LGA1700", 6, 12, 4.4, 65, 117, "Yes", 12300, 60), "The i5-12400 with integrated graphics: works without a graphics card."),
    p("Intel Core i5-13400F", "Intel", 160, 14, cpu("LGA1700", 10, 16, 4.6, 65, 148, "No", 16000, 63), "10-core LGA1700 processor, good for gaming and light work."),
    // Mainstream
    p("AMD Ryzen 5 8600G", "AMD", 200, 15, cpu("AM5", 6, 12, 5.0, 65, 88, "Yes", 13900, 60), "6-core AM5 APU with strong Radeon 760M integrated graphics."),
    p("AMD Ryzen 5 7600", "AMD", 190, 30, cpu("AM5", 6, 12, 5.1, 65, 88, "Yes", 14800, 68), "6-core AM5 processor with DDR5 support, efficient and fast."),
    p("AMD Ryzen 5 9600X", "AMD", 200, 16, cpu("AM5", 6, 12, 5.4, 65, 88, "Yes", 16500, 73), "6-core Zen 5 processor, one of the best values for gaming."),
    p("AMD Ryzen 7 5700X3D", "AMD", 250, 14, cpu("AM4", 8, 16, 4.1, 105, 142, "No", 13500, 71), "3D V-Cache gaming CPU, the best upgrade for an existing AM4 PC."),
    p("AMD Ryzen 7 7700", "AMD", 230, 12, cpu("AM5", 8, 16, 5.3, 65, 88, "Yes", 19000, 73), "8-core AM5 processor for gaming and work, with a low power draw."),
    p("AMD Ryzen 7 9700X", "AMD", 330, 12, cpu("AM5", 8, 16, 5.5, 65, 88, "Yes", 20000, 78), "8-core Zen 5 processor, fast and very efficient."),
    p("Intel Core Ultra 5 245K", "Intel", 230, 12, cpu("LGA1851", 14, 14, 5.2, 125, 159, "Yes", 25000, 70), "14-core Arrow Lake processor on the new LGA1851 platform."),
    p("Intel Core i5-14600K", "Intel", 300, 14, cpu("LGA1700", 14, 20, 5.3, 125, 181, "Yes", 24000, 75), "14-core unlocked processor, strong in both games and work."),
    // High end
    p("AMD Ryzen 7 7800X3D", "AMD", 450, 12, cpu("AM5", 8, 16, 5.0, 120, 162, "Yes", 18000, 90), "8-core gaming CPU with 3D V-Cache, one of the fastest for games."),
    p("AMD Ryzen 7 9800X3D", "AMD", 480, 10, cpu("AM5", 8, 16, 5.2, 120, 162, "Yes", 23000, 100), "The fastest gaming processor, with second-generation 3D V-Cache."),
    p("Intel Core Ultra 7 265K", "Intel", 290, 10, cpu("LGA1851", 20, 20, 5.5, 125, 250, "Yes", 36000, 76), "20-core LGA1851 processor for heavy work and gaming."),
    p("Intel Core i7-14700K", "Intel", 400, 10, cpu("LGA1700", 20, 28, 5.6, 125, 253, "Yes", 35000, 79), "20-core unlocked processor for high-end gaming and content creation."),
    p("Intel Core i9-14900K", "Intel", 450, 7, cpu("LGA1700", 24, 32, 6.0, 125, 253, "Yes", 38500, 82), "24-core Intel flagship that boosts up to 6 GHz."),
    p("AMD Ryzen 9 7950X", "AMD", 550, 8, cpu("AM5", 16, 32, 5.7, 170, 230, "Yes", 38000, 78), "16-core processor for rendering, compiling and heavy multitasking."),
    p("Intel Core Ultra 9 285K", "Intel", 550, 6, cpu("LGA1851", 24, 24, 5.7, 125, 250, "Yes", 42000, 80), "24-core Intel flagship on LGA1851, for rendering and compiling."),
    p("AMD Ryzen 9 9950X", "AMD", 600, 6, cpu("AM5", 16, 32, 5.7, 170, 230, "Yes", 42000, 82), "16-core Zen 5 flagship for rendering, compiling and AI work."),
  ],
  "Graphics Cards": [
    // Entry
    p("MSI GeForce RTX 3050 Ventus 2X 6G OC", "MSI", 170, 12, gpu("NVIDIA", 6, 1492, 70, 189, 3, 5200, 300), "Low-power card for light games and extra monitors, no power cable needed."),
    p("Sapphire Pulse Radeon RX 6600 8GB", "Sapphire", 200, 14, gpu("AMD", 8, 2491, 132, 193, 4, 8200, 500), "The budget 1080p classic: high settings in most games."),
    p("ZOTAC Gaming GeForce RTX 3060 Twin Edge 12GB", "ZOTAC", 280, 15, gpu("NVIDIA", 12, 1777, 170, 224, 4, 8700, 550), "Popular 12 GB card for 1080p gaming and light AI work."),
    p("Intel Arc A750 Limited Edition", "Intel", 200, 9, gpu("Intel", 8, 2050, 225, 267, 4, 9500, 600, "Black", "Yes"), "Budget 1080p card with AV1 encoding, great for streamers."),
    p("MSI GeForce RTX 4060 Ventus 2X 8G", "MSI", 300, 18, gpu("NVIDIA", 8, 2460, 115, 199, 4, 10600, 550), "Compact RTX 4060 for 1080p gaming with DLSS 3."),
    p("Sapphire Pulse Radeon RX 7600 8GB", "Sapphire", 260, 16, gpu("AMD", 8, 2655, 165, 240, 4, 10800, 550), "Affordable 1080p graphics card from Sapphire's Pulse line."),
    p("XFX Speedster SWFT 210 Radeon RX 7600 XT 16GB", "XFX", 320, 12, gpu("AMD", 16, 2755, 190, 247, 4, 11200, 600), "1080p card with a generous 16 GB of VRAM."),
    p("Intel Arc B580 Limited Edition", "Intel", 250, 12, gpu("Intel", 12, 2670, 190, 272, 4, 11800, 600), "12 GB Battlemage card, the best value for 1080p and light 1440p."),
    p("MSI GeForce RTX 5060 Ventus 2X OC 8G", "MSI", 300, 16, gpu("NVIDIA", 8, 2535, 145, 197, 4, 12800, 550), "RTX 50-series 1080p card with DLSS 4."),
    // Mainstream
    p("ASUS Dual GeForce RTX 4060 Ti 16GB", "ASUS", 450, 9, gpu("NVIDIA", 16, 2535, 165, 227, 4, 13500, 550), "RTX 4060 Ti with 16 GB of VRAM, good for games and AI hobby work."),
    p("Gigabyte GeForce RTX 5060 Ti AERO OC 16G", "Gigabyte", 450, 10, gpu("NVIDIA", 16, 2647, 180, 281, 4, 15000, 650, "White", "Yes"), "White RTX 5060 Ti with 16 GB, for 1080p ultra and 1440p."),
    p("Sapphire Pulse Radeon RX 9060 XT 16GB", "Sapphire", 370, 12, gpu("AMD", 16, 3290, 160, 240, 4, 15500, 500), "16 GB RDNA 4 card, great value for 1440p."),
    p("Gigabyte Radeon RX 7700 XT Gaming OC 12G", "Gigabyte", 420, 10, gpu("AMD", 12, 2599, 245, 302, 4, 17000, 700, "Black", "Yes"), "Solid 1440p card with 12 GB of VRAM and a triple-fan cooler."),
    p("Sapphire Pulse Radeon RX 7800 XT 16GB", "Sapphire", 500, 11, gpu("AMD", 16, 2430, 263, 280, 4, 19800, 700), "Strong 1440p card with 16 GB of VRAM."),
    p("Gigabyte GeForce RTX 4070 SUPER WINDFORCE OC 12G", "Gigabyte", 600, 13, gpu("NVIDIA", 12, 2475, 220, 261, 4, 20500, 650), "Excellent 1440p performance with DLSS 3 and efficient power use."),
    p("Gigabyte GeForce RTX 5070 AERO OC 12G", "Gigabyte", 560, 10, gpu("NVIDIA", 12, 2587, 250, 304, 4, 22500, 650, "White", "Yes"), "White RTX 5070 for high refresh 1440p, with DLSS 4."),
    // High end
    p("MSI GeForce RTX 4070 Ti SUPER Ventus 3X 16G", "MSI", 800, 8, gpu("NVIDIA", 16, 2610, 285, 308, 4, 24000, 700), "16 GB RTX 4070 Ti SUPER for high refresh 1440p and entry 4K."),
    p("PowerColor Reaper Radeon RX 9070 16GB", "PowerColor", 560, 10, gpu("AMD", 16, 2520, 220, 248, 4, 25000, 650), "Compact RDNA 4 card for 1440p ultra and entry 4K."),
    p("MSI GeForce RTX 5070 Ti Ventus 3X OC 16G", "MSI", 780, 8, gpu("NVIDIA", 16, 2482, 300, 303, 4, 27500, 750), "16 GB RTX 5070 Ti for 1440p ultra and 4K."),
    p("ASUS TUF Gaming GeForce RTX 4080 SUPER 16GB", "ASUS", 1000, 6, gpu("NVIDIA", 16, 2550, 320, 348, 4, 28500, 750, "Black", "Yes"), "High-end 4K card with a durable TUF cooler."),
    p("Sapphire Pulse Radeon RX 9070 XT 16GB", "Sapphire", 650, 10, gpu("AMD", 16, 2970, 304, 310, 4, 29000, 750), "AMD's fastest RDNA 4 card, strong at 4K for the price."),
    p("Sapphire Pulse Radeon RX 7900 XTX 24GB", "Sapphire", 900, 5, gpu("AMD", 24, 2500, 355, 313, 4, 29500, 800), "AMD's flagship with 24 GB of VRAM for 4K gaming."),
    p("ASUS Prime GeForce RTX 5080 OC 16GB", "ASUS", 1100, 6, gpu("NVIDIA", 16, 2700, 360, 304, 4, 32500, 850), "RTX 5080 for 4K high refresh gaming."),
    p("ASUS TUF Gaming GeForce RTX 4090 24GB", "ASUS", 1800, 3, gpu("NVIDIA", 24, 2520, 450, 348, 4, 36000, 850, "Black", "Yes"), "Previous-generation flagship with 24 GB for 4K and AI workloads."),
    p("ASUS TUF Gaming GeForce RTX 5090 32GB", "ASUS", 2400, 2, gpu("NVIDIA", 32, 2580, 575, 348, 4, 48000, 1000, "Black", "Yes"), "The fastest consumer graphics card, with 32 GB for 4K and large AI models."),
  ],
  Motherboards: [
    // AM4 (DDR4)
    p("MSI B550M PRO-VDH", "MSI", 100, 14, board("AM4", "B550", "DDR4", "Micro-ATX", 2, "No"), "Micro-ATX AM4 board with two M.2 slots."),
    p("ASRock B550 Steel Legend", "ASRock", 140, 9, board("AM4", "B550", "DDR4", "ATX", 2, "No"), "Full ATX AM4 board with PCIe 4.0 and a clean white-grey look."),
    // AM5 (DDR5)
    p("ASRock A620M-HDV/M.2+", "ASRock", 100, 12, board("AM5", "A620", "DDR5", "Micro-ATX", 1, "No"), "Entry AM5 board, the cheapest way onto DDR5. For 65W processors."),
    p("MSI PRO B650M-A WIFI", "MSI", 150, 12, board("AM5", "B650", "DDR5", "Micro-ATX", 2, "Yes"), "Micro-ATX AM5 board with Wi-Fi 6E and solid power delivery."),
    p("ASUS TUF GAMING B650-PLUS WIFI", "ASUS", 200, 10, board("AM5", "B650", "DDR5", "ATX", 3, "Yes"), "Durable AM5 board with Wi-Fi 6 and three M.2 slots."),
    p("MSI MAG B650 TOMAHAWK WIFI", "MSI", 220, 9, board("AM5", "B650", "DDR5", "ATX", 3, "Yes"), "Well-cooled AM5 board, a favourite for Ryzen gaming builds."),
    p("Gigabyte B650 AORUS ELITE AX", "Gigabyte", 220, 10, board("AM5", "B650", "DDR5", "ATX", 4, "Yes"), "Full ATX AM5 board with Wi-Fi 6E and four M.2 slots."),
    p("Gigabyte B850 AORUS ELITE WIFI7", "Gigabyte", 230, 10, board("AM5", "B850", "DDR5", "ATX", 4, "Yes"), "B850 board with Wi-Fi 7 and PCIe 5.0 storage."),
    p("ASUS ROG STRIX B650E-I GAMING WIFI", "ASUS", 300, 6, board("AM5", "B650E", "DDR5", "Mini-ITX", 2, "Yes"), "Premium Mini-ITX AM5 board for small builds."),
    p("MSI MAG X870 TOMAHAWK WIFI", "MSI", 290, 8, board("AM5", "X870", "DDR5", "ATX", 4, "Yes"), "X870 board with USB4 and Wi-Fi 7, ready for the fastest Ryzen CPUs."),
    p("ASUS ROG STRIX X870E-E GAMING WIFI", "ASUS", 500, 4, board("AM5", "X870E", "DDR5", "ATX", 5, "Yes"), "Flagship AM5 board with five M.2 slots and heavy-duty power delivery."),
    // LGA1700
    p("MSI PRO H610M-E DDR4", "MSI", 85, 12, board("LGA1700", "H610", "DDR4", "Micro-ATX", 1, "No"), "Basic Intel board for office PCs with 65W processors."),
    p("MSI PRO B760M-A DDR4", "MSI", 110, 12, board("LGA1700", "B760", "DDR4", "Micro-ATX", 2, "No"), "Micro-ATX Intel board that keeps cheaper DDR4 memory."),
    p("MSI PRO B760M-A WIFI", "MSI", 150, 10, board("LGA1700", "B760", "DDR5", "Micro-ATX", 2, "Yes"), "Micro-ATX Intel board with DDR5 and Wi-Fi 6E."),
    p("Gigabyte B760 AORUS ELITE AX DDR4", "Gigabyte", 180, 8, board("LGA1700", "B760", "DDR4", "ATX", 3, "Yes"), "Full ATX Intel board with Wi-Fi that keeps DDR4 memory."),
    p("ASUS ROG STRIX B760-I GAMING WIFI", "ASUS", 210, 6, board("LGA1700", "B760", "DDR5", "Mini-ITX", 2, "Yes"), "Mini-ITX Intel board for small DDR5 builds."),
    p("ASUS TUF GAMING Z790-PLUS WIFI", "ASUS", 250, 8, board("LGA1700", "Z790", "DDR5", "ATX", 4, "Yes"), "Z790 board for unlocked Intel CPUs, with Wi-Fi and four M.2 slots."),
    // LGA1851
    p("MSI PRO B860M-A WIFI", "MSI", 170, 10, board("LGA1851", "B860", "DDR5", "Micro-ATX", 3, "Yes"), "Micro-ATX board for Intel Core Ultra 200 processors."),
    p("Gigabyte B860I AORUS PRO ICE", "Gigabyte", 230, 6, board("LGA1851", "B860", "DDR5", "Mini-ITX", 2, "Yes"), "White Mini-ITX board for small Core Ultra builds."),
    p("ASUS TUF GAMING Z890-PLUS WIFI", "ASUS", 300, 8, board("LGA1851", "Z890", "DDR5", "ATX", 4, "Yes"), "Z890 board for unlocked Core Ultra processors, with Wi-Fi 7."),
  ],
  Memory: [
    p("Corsair Vengeance LPX 16GB (2x8GB) DDR4-3200", "Corsair", 40, 40, { Type: "DDR4", Capacity: 16, Speed: 3200, Color: "Black", RGB: "No" }, "Low-profile DDR4 kit that fits under any cooler."),
    p("Kingston FURY Beast 32GB (2x16GB) DDR4-3200", "Kingston", 65, 25, { Type: "DDR4", Capacity: 32, Speed: 3200, Color: "Black", RGB: "No" }, "32 GB of DDR4 for AM4 and DDR4 Intel builds."),
    p("Corsair Vengeance LPX 32GB (2x16GB) DDR4-3600", "Corsair", 70, 30, { Type: "DDR4", Capacity: 32, Speed: 3600, Color: "Black", RGB: "No" }, "32 GB DDR4 kit for gaming and multitasking."),
    p("Kingston FURY Beast 64GB (2x32GB) DDR4-3200", "Kingston", 130, 12, { Type: "DDR4", Capacity: 64, Speed: 3200, Color: "Black", RGB: "No" }, "64 GB of DDR4 for virtual machines and big projects on older platforms."),
    p("Kingston FURY Beast 16GB (2x8GB) DDR5-5600", "Kingston", 55, 35, { Type: "DDR5", Capacity: 16, Speed: 5600, Color: "Black", RGB: "No" }, "Affordable DDR5 kit for AM5 and Intel builds."),
    p("Corsair Vengeance 32GB (2x16GB) DDR5-5600", "Corsair", 90, 25, { Type: "DDR5", Capacity: 32, Speed: 5600, Color: "Black", RGB: "No" }, "Plain 32 GB DDR5 kit, no lighting, low profile."),
    p("TeamGroup T-Force Delta RGB 32GB (2x16GB) DDR5-6000", "TeamGroup", 100, 18, { Type: "DDR5", Capacity: 32, Speed: 6000, Color: "Black", RGB: "Yes" }, "Value DDR5-6000 kit with a wide RGB light bar."),
    p("G.Skill Trident Z5 RGB 32GB (2x16GB) DDR5-6000", "G.Skill", 110, 25, { Type: "DDR5", Capacity: 32, Speed: 6000, Color: "Black", RGB: "Yes" }, "DDR5-6000, the sweet spot for Ryzen 7000, with RGB lighting."),
    p("Corsair Vengeance RGB 32GB (2x16GB) DDR5-6000", "Corsair", 115, 20, { Type: "DDR5", Capacity: 32, Speed: 6000, Color: "Black", RGB: "Yes" }, "DDR5-6000 kit with ten-zone RGB lighting."),
    p("Corsair Vengeance RGB 32GB (2x16GB) DDR5-6000 White", "Corsair", 120, 15, { Type: "DDR5", Capacity: 32, Speed: 6000, Color: "White", RGB: "Yes" }, "The white version of Corsair's RGB DDR5-6000 kit, for white builds."),
    p("G.Skill Trident Z5 RGB 64GB (2x32GB) DDR5-6000", "G.Skill", 200, 10, { Type: "DDR5", Capacity: 64, Speed: 6000, Color: "Black", RGB: "Yes" }, "64 GB kit for editing, 3D and virtual machines."),
    p("Corsair Vengeance 96GB (2x48GB) DDR5-6000", "Corsair", 260, 8, { Type: "DDR5", Capacity: 96, Speed: 6000, Color: "Black", RGB: "No" }, "96 GB in two sticks, for large datasets and AI models."),
    p("Kingston FURY Beast 128GB (4x32GB) DDR5-5600", "Kingston", 360, 5, { Type: "DDR5", Capacity: 128, Speed: 5600, Color: "Black", RGB: "No" }, "128 GB workstation kit for heavy virtualization and data work."),
  ],
  Storage: [
    p("Crucial P3 500GB", "Crucial", 40, 25, { Type: "SSD", Interface: "NVMe", Capacity: 500, "Read Speed": 3500 }, "Budget NVMe drive for office PCs."),
    p("Kingston NV2 1TB", "Kingston", 60, 30, { Type: "SSD", Interface: "NVMe", Capacity: 1000, "Read Speed": 3500 }, "Budget NVMe drive, much faster than any SATA SSD."),
    p("WD Blue SN580 1TB", "WD", 65, 35, { Type: "SSD", Interface: "NVMe", Capacity: 1000, "Read Speed": 4150 }, "Fast PCIe 4.0 NVMe drive at a budget price."),
    p("Samsung 870 EVO 1TB", "Samsung", 70, 30, { Type: "SSD", Interface: "SATA", Capacity: 1000, "Read Speed": 560 }, "Reliable 2.5\" SATA SSD, a big upgrade over hard drives."),
    p("Samsung 990 EVO 1TB", "Samsung", 90, 25, { Type: "SSD", Interface: "NVMe", Capacity: 1000, "Read Speed": 5000 }, "Efficient NVMe drive that works in PCIe 4.0 and 5.0 slots."),
    p("Seagate BarraCuda 2TB", "Seagate", 60, 20, { Type: "HDD", Interface: "SATA", Capacity: 2000, "Read Speed": 220 }, "3.5-inch hard drive for cheap bulk storage: photos, videos, backups."),
    p("Crucial P3 Plus 2TB", "Crucial", 120, 20, { Type: "SSD", Interface: "NVMe", Capacity: 2000, "Read Speed": 5000 }, "2 TB of PCIe 4.0 storage at a low price per GB."),
    p("WD Black SN850X 2TB", "WD", 150, 18, { Type: "SSD", Interface: "NVMe", Capacity: 2000, "Read Speed": 7300 }, "High-end PCIe 4.0 NVMe drive for games and big projects."),
    p("Samsung 9100 PRO 2TB", "Samsung", 250, 8, { Type: "SSD", Interface: "NVMe", Capacity: 2000, "Read Speed": 14700 }, "PCIe 5.0 drive, twice as fast as the best PCIe 4.0 drives."),
    p("Crucial P3 Plus 4TB", "Crucial", 230, 10, { Type: "SSD", Interface: "NVMe", Capacity: 4000, "Read Speed": 4800 }, "4 TB of NVMe storage for big game libraries and footage."),
    p("Samsung 990 PRO 4TB", "Samsung", 320, 7, { Type: "SSD", Interface: "NVMe", Capacity: 4000, "Read Speed": 7450 }, "4 TB of top-speed PCIe 4.0 storage."),
  ],
  "Power Supplies": [
    p("Thermaltake Smart 500W", "Thermaltake", 40, 20, { Wattage: 500, "Form Factor": "ATX", Efficiency: "80+ White" }, "Basic 500 W unit for office PCs without a graphics card."),
    p("EVGA 550 BR", "EVGA", 50, 20, { Wattage: 550, "Form Factor": "ATX", Efficiency: "80+ Bronze" }, "550 W bronze unit for budget builds."),
    p("MSI MAG A650BN", "MSI", 60, 20, { Wattage: 650, "Form Factor": "ATX", Efficiency: "80+ Bronze" }, "Budget 650 W bronze power supply."),
    p("Corsair RM650e", "Corsair", 85, 22, { Wattage: 650, "Form Factor": "ATX", Efficiency: "80+ Gold" }, "Quiet, fully modular 650 W gold power supply."),
    p("Corsair RM750e", "Corsair", 100, 25, { Wattage: 750, "Form Factor": "ATX", Efficiency: "80+ Gold" }, "Fully modular 750 W gold unit, enough for most gaming PCs."),
    p("be quiet! Pure Power 12 M 750W", "be quiet!", 105, 12, { Wattage: 750, "Form Factor": "ATX", Efficiency: "80+ Gold" }, "Modular 750 W gold unit with a native 12VHPWR cable."),
    p("Seasonic FOCUS GX-850", "Seasonic", 130, 14, { Wattage: 850, "Form Factor": "ATX", Efficiency: "80+ Gold" }, "850 W gold power supply with a 10-year warranty."),
    p("Corsair RM850x", "Corsair", 135, 14, { Wattage: 850, "Form Factor": "ATX", Efficiency: "80+ Gold" }, "Quiet, fully modular 850 W gold unit with a 10-year warranty."),
    p("Seasonic PRIME PX-1000", "Seasonic", 230, 6, { Wattage: 1000, "Form Factor": "ATX", Efficiency: "80+ Platinum" }, "1000 W platinum unit for high-end GPUs."),
    p("Corsair RM1200x Shift", "Corsair", 250, 5, { Wattage: 1200, "Form Factor": "ATX", Efficiency: "80+ Gold" }, "1200 W unit with side-mounted cables, for RTX 5090 builds."),
    p("Corsair SF750", "Corsair", 170, 8, { Wattage: 750, "Form Factor": "SFX", Efficiency: "80+ Platinum" }, "Small SFX power supply for Mini-ITX cases."),
    p("Cooler Master V850 SFX Gold", "Cooler Master", 170, 6, { Wattage: 850, "Form Factor": "SFX", Efficiency: "80+ Gold" }, "850 W in an SFX size, for powerful small builds."),
  ],
  Cases: [
    p("Montech AIR 100 LITE", "Montech", 50, 15, pcCase(["Micro-ATX", "Mini-ITX"], 330, 161, 240, "Black", "No"), "Compact Micro-ATX case with a mesh front for good airflow."),
    p("Phanteks XT PRO", "Phanteks", 80, 12, pcCase(ATX_UP, 415, 184, 360, "Black", "No"), "Roomy ATX airflow case that fits almost any part."),
    p("NZXT H5 Flow", "NZXT", 95, 12, pcCase(ATX_UP, 365, 165, 280, "Black", "No"), "Compact mid-tower with a perforated front for airflow."),
    p("Cooler Master MasterBox NR200P", "Cooler Master", 100, 7, pcCase(["Mini-ITX"], 330, 155, 280, "Black", "No", ["SFX", "ATX"]), "Small form factor Mini-ITX case that still fits big GPUs."),
    p("Corsair 4000D Airflow", "Corsair", 105, 14, pcCase(ATX_UP, 360, 170, 360, "Black", "No"), "Easy-to-build airflow case with great cable management."),
    p("Lian Li LANCOOL 216 RGB White", "Lian Li", 110, 9, pcCase(ATX_UP, 392, 180, 360, "White", "Yes"), "White ATX case with two 160 mm RGB fans in front."),
    p("Corsair 3500X RGB White", "Corsair", 110, 10, pcCase(ATX_UP, 410, 170, 360, "White", "Yes"), "White panoramic-glass case with three RGB fans."),
    p("NZXT H6 Flow White", "NZXT", 115, 10, pcCase(ATX_UP, 365, 163, 360, "White", "No"), "White dual-chamber case with angled front fans."),
    p("Fractal Design North", "Fractal Design", 140, 8, pcCase(ATX_UP, 355, 170, 360, "Black", "No"), "Mid-tower with a real wood front panel."),
    p("Lian Li A4-H2O", "Lian Li", 150, 5, pcCase(["Mini-ITX"], 322, 55, 240, "Other", "No", ["SFX"]), "11-litre Mini-ITX case for a 240 mm AIO and an SFX power supply."),
    p("Lian Li O11 Dynamic EVO", "Lian Li", 160, 6, pcCase(["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"], 426, 167, 360, "Black", "No"), "Dual-chamber showcase case with glass on two sides."),
    p("Fractal Design Terra", "Fractal Design", 180, 5, pcCase(["Mini-ITX"], 322, 77, 0, "Other", "No", ["SFX"]), "Tiny wood-and-aluminium Mini-ITX case for low-profile coolers."),
  ],
  "CPU Coolers": [
    p("Thermalright Assassin X 120 Refined SE", "Thermalright", 20, 30, { Type: "Air", "Socket Support": ALL_SOCKETS, "Max TDP": 180, Height: 154, "Noise Level": 26, Color: "Black", RGB: "No" }, "Budget single-tower air cooler that beats most stock coolers."),
    p("DeepCool AK400", "DeepCool", 35, 25, { Type: "Air", "Socket Support": ALL_SOCKETS, "Max TDP": 220, Height: 155, "Noise Level": 29, Color: "Black", RGB: "No" }, "Single-tower cooler that handles mid-range CPUs quietly."),
    p("Thermalright Peerless Assassin 120 SE", "Thermalright", 40, 25, { Type: "Air", "Socket Support": ALL_SOCKETS, "Max TDP": 260, Height: 155, "Noise Level": 26, Color: "Black", RGB: "No" }, "Dual-tower air cooler with performance close to 240 mm AIOs."),
    p("Thermalright Peerless Assassin 120 SE White", "Thermalright", 42, 15, { Type: "Air", "Socket Support": ALL_SOCKETS, "Max TDP": 260, Height: 155, "Noise Level": 26, Color: "White", RGB: "No" }, "The white version of the Peerless Assassin, for white builds."),
    p("Noctua NH-L9a-AM5", "Noctua", 50, 8, { Type: "Air", "Socket Support": ["AM5"], "Max TDP": 95, Height: 37, "Noise Level": 23, Color: "Other", RGB: "No" }, "Low-profile cooler for small AM5 builds."),
    p("ARCTIC Liquid Freezer III 240", "ARCTIC", 75, 12, { Type: "Liquid", "Socket Support": ALL_SOCKETS, "Max TDP": 250, "Radiator Size": 240, "Noise Level": 22, Color: "Black", RGB: "No" }, "240 mm AIO for small cases and mid-range CPUs."),
    p("ARCTIC Liquid Freezer III 280", "ARCTIC", 90, 10, { Type: "Liquid", "Socket Support": ALL_SOCKETS, "Max TDP": 280, "Radiator Size": 280, "Noise Level": 22, Color: "Black", RGB: "No" }, "280 mm AIO, quieter than a 240 at the same load."),
    p("Noctua NH-D15", "Noctua", 110, 8, { Type: "Air", "Socket Support": ALL_SOCKETS, "Max TDP": 250, Height: 165, "Noise Level": 25, Color: "Other", RGB: "No" }, "Legendary dual-tower air cooler, very quiet under load."),
    p("ARCTIC Liquid Freezer III 360", "ARCTIC", 120, 10, { Type: "Liquid", "Socket Support": ALL_SOCKETS, "Max TDP": 300, "Radiator Size": 360, "Noise Level": 22, Color: "Black", RGB: "No" }, "360 mm AIO liquid cooler for the hottest CPUs."),
    p("NZXT Kraken 240", "NZXT", 140, 7, { Type: "Liquid", "Socket Support": ALL_SOCKETS, "Max TDP": 250, "Radiator Size": 240, "Noise Level": 30, Color: "Black", RGB: "No" }, "240 mm AIO with an LCD screen on the pump."),
    p("NZXT Kraken 360 RGB White", "NZXT", 180, 6, { Type: "Liquid", "Socket Support": ALL_SOCKETS, "Max TDP": 300, "Radiator Size": 360, "Noise Level": 30, Color: "White", RGB: "Yes" }, "White 360 mm AIO with RGB fans and an LCD on the pump."),
  ],
  "Gaming PCs": [
    p("setup-store Starter 1080p", "setup-store", 900, 5, { CPU: "AMD Ryzen 5 7600", GPU: "Radeon RX 7600 8GB", RAM: 16, Storage: 1000, "Power Supply": 650 }, "Ready-to-play PC for high settings at 1080p."),
    p("setup-store Pro 1440p", "setup-store", 1650, 4, { CPU: "AMD Ryzen 7 7800X3D", GPU: "GeForce RTX 4070 SUPER 12GB", RAM: 32, Storage: 2000, "Power Supply": 750 }, "Built for high refresh rate 1440p gaming."),
    p("setup-store Ultra 4K", "setup-store", 2450, 2, { CPU: "AMD Ryzen 7 7800X3D", GPU: "GeForce RTX 4080 SUPER 16GB", RAM: 32, Storage: 2000, "Power Supply": 850 }, "4K gaming with ray tracing, no compromises."),
  ],
  Workstations: [
    p("setup-store Creator", "setup-store", 2300, 3, { CPU: "AMD Ryzen 9 7950X", GPU: "GeForce RTX 4060 Ti 16GB", RAM: 64, Storage: 4000, "Power Supply": 850 }, "16 cores and 64 GB of RAM for video editing and 3D."),
  ],
  "Gaming Chairs": [
    p("Secretlab TITAN Evo", "Secretlab", 549, 10, { Material: "PU Leather", "Max Load": 130, Recline: 165, Color: "Black" }, "Ergonomic chair with adjustable lumbar support and 4D armrests."),
    p("noblechairs HERO", "noblechairs", 429, 8, { Material: "PU Leather", "Max Load": 150, Recline: 135, Color: "Black" }, "Firm, supportive chair with a wide seat."),
    p("Corsair TC100 RELAXED Fabric", "Corsair", 229, 12, { Material: "Fabric", "Max Load": 120, Recline: 160, Color: "Grey" }, "Breathable fabric chair with a roomy seat."),
    p("Razer Iskur V2", "Razer", 650, 5, { Material: "PU Leather", "Max Load": 136, Recline: 152, Color: "Black" }, "Gaming chair with adaptive lumbar support built into the backrest."),
    p("AndaSeat Kaiser 3", "AndaSeat", 450, 6, { Material: "PU Leather", "Max Load": 180, Recline: 160, Color: "Black" }, "Big, sturdy chair with a magnetic head pillow and 4D armrests."),
    p("Herman Miller x Logitech G Embody", "Herman Miller", 1795, 2, { Material: "Fabric", "Max Load": 136, Recline: 120, Color: "Black" }, "Premium ergonomic chair designed for long gaming sessions."),
  ],
  Desks: [
    p("FlexiSpot E7 Standing Desk 140x70", "FlexiSpot", 499, 6, { Width: 140, Depth: 70, "Height Adjustable": "Yes", "Max Load": 125, Color: "Black" }, "Electric dual-motor standing desk with memory presets."),
    p("Secretlab MAGNUS Pro", "Secretlab", 799, 4, { Width: 150, Depth: 70, "Height Adjustable": "Yes", "Max Load": 120, Color: "Black" }, "Metal standing desk with built-in cable management."),
    p("Arozzi Arena Gaming Desk", "Arozzi", 299, 7, { Width: 160, Depth: 82, "Height Adjustable": "No", "Max Load": 80, Color: "Black" }, "Extra wide desk with a full-surface mouse pad."),
    p("IKEA UPPSPEL Gaming Desk", "IKEA", 250, 6, { Width: 140, Depth: 80, "Height Adjustable": "No", "Max Load": 50, Color: "Black" }, "Gaming desk made with Republic of Gamers, with a cable tray."),
    p("FlexiSpot E7 Pro", "FlexiSpot", 580, 4, { Width: 140, Depth: 70, "Height Adjustable": "Yes", "Max Load": 150, Color: "Black" }, "Sturdy electric standing desk with a C-shaped frame for knee room."),
  ],
  Mice: [
    p("Logitech G Pro X Superlight 2", "Logitech", 159, 15, { Connection: "Wireless", DPI: 32000, Weight: 60, Buttons: 5, RGB: "No" }, "60 g wireless mouse made for competitive shooters."),
    p("Razer DeathAdder V3", "Razer", 90, 18, { Connection: "Wired", DPI: 30000, Weight: 59, Buttons: 6, RGB: "No" }, "Light, ergonomic wired mouse for right-handed players."),
    p("Logitech G502 X", "Logitech", 80, 20, { Connection: "Wired", DPI: 25600, Weight: 89, Buttons: 13, RGB: "No" }, "The classic G502 shape with hybrid optical switches and 13 buttons."),
  ],
  Keyboards: [
    p("Logitech G Pro X TKL", "Logitech", 200, 10, { Layout: "TKL", Connection: "Wireless", Switches: "GX Brown Tactile", RGB: "Yes" }, "Wireless tenkeyless keyboard built for esports."),
    p("Razer BlackWidow V4", "Razer", 170, 10, { Layout: "Full-size", Connection: "Wired", Switches: "Razer Green", RGB: "Yes" }, "Full-size mechanical keyboard with macro keys and a media dial."),
    p("Keychron K8 Pro", "Keychron", 110, 12, { Layout: "TKL", Connection: "Wireless", Switches: "Gateron G Pro Brown", RGB: "Yes" }, "Hot-swappable wireless keyboard, fully programmable."),
  ],
  Headsets: [
    p("HyperX Cloud III", "HyperX", 100, 15, { Connection: "Wired", "Surround Sound": "Yes", Weight: 310 }, "Comfortable wired headset with a clear detachable mic."),
    p("SteelSeries Arctis Nova 7", "SteelSeries", 180, 10, { Connection: "Wireless", "Surround Sound": "Yes", Weight: 325, "Battery Life": 38 }, "Wireless headset that connects to PC and phone at the same time."),
  ],
  Monitors: [
    p("LG UltraGear 27GP850-B", "LG", 300, 8, { Size: 27, Resolution: "1440p", "Refresh Rate": 180, Panel: "IPS", "Response Time": 1 }, "27-inch 1440p Nano IPS monitor, fast and color-accurate."),
    p("Samsung Odyssey G5 27", "Samsung", 250, 9, { Size: 27, Resolution: "1440p", "Refresh Rate": 165, Panel: "VA", "Response Time": 1 }, "Curved 27-inch 1440p monitor with deep contrast."),
    p("ASUS TUF Gaming VG27AQ", "ASUS", 280, 7, { Size: 27, Resolution: "1440p", "Refresh Rate": 165, Panel: "IPS", "Response Time": 1 }, "27-inch 1440p IPS monitor with G-SYNC compatibility."),
  ],
};

// Passwords are only for local demos; change them on a real deployment.
export const USERS = [
  { username: "admin", email: "admin@setupstore.dev", password: "Admin12345", role: "admin" },
  { username: "demo", email: "demo@setupstore.dev", password: "Demo12345", role: "customer" },
];

// Sample orders for the demo customer, so "best sellers" and the admin stats have data.
// items: [product name, quantity]. daysAgo: when the order was placed.
export const ORDERS = [
  { daysAgo: 28, status: "delivered", items: [["AMD Ryzen 7 7800X3D", 1], ["Gigabyte B650 AORUS ELITE AX", 1], ["G.Skill Trident Z5 RGB 32GB (2x16GB) DDR5-6000", 1]] },
  { daysAgo: 24, status: "delivered", items: [["Gigabyte GeForce RTX 4070 SUPER WINDFORCE OC 12G", 1], ["Corsair RM750e", 1]] },
  { daysAgo: 20, status: "delivered", items: [["WD Blue SN580 1TB", 2], ["Thermalright Peerless Assassin 120 SE", 1]] },
  { daysAgo: 16, status: "delivered", items: [["AMD Ryzen 5 7600", 1], ["Kingston FURY Beast 16GB (2x8GB) DDR5-5600", 1]] },
  { daysAgo: 12, status: "cancelled", items: [["ASUS TUF Gaming GeForce RTX 4090 24GB", 1]] },
  { daysAgo: 9, status: "shipped", items: [["Secretlab TITAN Evo", 1]] },
  { daysAgo: 6, status: "shipped", items: [["AMD Ryzen 7 7800X3D", 1], ["Gigabyte GeForce RTX 4070 SUPER WINDFORCE OC 12G", 1]] },
  { daysAgo: 3, status: "pending", items: [["setup-store Pro 1440p", 1]] },
  { daysAgo: 1, status: "pending", items: [["WD Blue SN580 1TB", 1], ["G.Skill Trident Z5 RGB 32GB (2x16GB) DDR5-6000", 1]] },
];

export const SHIPPING_ADDRESS = "Demo customer, 1 Sample Street";
