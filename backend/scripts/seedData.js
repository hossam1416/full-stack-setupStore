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

const ALL_SOCKETS = ["AM4", "AM5", "LGA1700"];

export const PRODUCTS = {
  Processors: [
    p("AMD Ryzen 5 5600", "AMD", 110, 25, { Socket: "AM4", Cores: 6, Threads: 12, "Boost Clock": 4.4, "Power Consumption": 65, "Integrated Graphics": "No", "Performance Score": 21500 }, "6-core AM4 processor, a great value pick for 1080p gaming."),
    p("AMD Ryzen 5 8600G", "AMD", 200, 15, { Socket: "AM5", Cores: 6, Threads: 12, "Boost Clock": 5.0, "Power Consumption": 65, "Integrated Graphics": "Yes", "Performance Score": 26500 }, "6-core AM5 APU with strong Radeon 760M integrated graphics."),
    p("AMD Ryzen 5 7600", "AMD", 190, 30, { Socket: "AM5", Cores: 6, Threads: 12, "Boost Clock": 5.1, "Power Consumption": 65, "Integrated Graphics": "Yes", "Performance Score": 27000 }, "6-core AM5 processor with DDR5 support, efficient and fast."),
    p("AMD Ryzen 7 7800X3D", "AMD", 450, 12, { Socket: "AM5", Cores: 8, Threads: 16, "Boost Clock": 5.0, "Power Consumption": 120, "Integrated Graphics": "Yes", "Performance Score": 34500 }, "8-core gaming CPU with 3D V-Cache, one of the fastest for games."),
    p("AMD Ryzen 9 7950X", "AMD", 550, 8, { Socket: "AM5", Cores: 16, Threads: 32, "Boost Clock": 5.7, "Power Consumption": 170, "Integrated Graphics": "Yes", "Performance Score": 63000 }, "16-core processor for rendering, compiling and heavy multitasking."),
    p("Intel Core i5-12400F", "Intel", 120, 20, { Socket: "LGA1700", Cores: 6, Threads: 12, "Boost Clock": 4.4, "Power Consumption": 65, "Integrated Graphics": "No", "Performance Score": 19500 }, "6-core LGA1700 processor, a budget favourite. Needs a graphics card."),
    p("Intel Core i5-14600K", "Intel", 300, 14, { Socket: "LGA1700", Cores: 14, Threads: 20, "Boost Clock": 5.3, "Power Consumption": 181, "Integrated Graphics": "Yes", "Performance Score": 39000 }, "14-core unlocked processor, strong in both games and work."),
    p("Intel Core i7-14700K", "Intel", 400, 10, { Socket: "LGA1700", Cores: 20, Threads: 28, "Boost Clock": 5.6, "Power Consumption": 253, "Integrated Graphics": "Yes", "Performance Score": 53000 }, "20-core unlocked processor for high-end gaming and content creation."),
    p("AMD Ryzen 7 5700X3D", "AMD", 250, 14, { Socket: "AM4", Cores: 8, Threads: 16, "Boost Clock": 4.1, "Power Consumption": 105, "Integrated Graphics": "No", "Performance Score": 27000 }, "3D V-Cache gaming CPU, the best upgrade for an existing AM4 PC."),
    p("AMD Ryzen 7 9700X", "AMD", 330, 12, { Socket: "AM5", Cores: 8, Threads: 16, "Boost Clock": 5.5, "Power Consumption": 65, "Integrated Graphics": "Yes", "Performance Score": 37000 }, "8-core Zen 5 processor, fast and very efficient."),
    p("AMD Ryzen 9 9950X", "AMD", 600, 6, { Socket: "AM5", Cores: 16, Threads: 32, "Boost Clock": 5.7, "Power Consumption": 170, "Integrated Graphics": "Yes", "Performance Score": 66000 }, "16-core Zen 5 flagship for rendering, compiling and AI work."),
    p("Intel Core i9-14900K", "Intel", 450, 7, { Socket: "LGA1700", Cores: 24, Threads: 32, "Boost Clock": 6.0, "Power Consumption": 253, "Integrated Graphics": "Yes", "Performance Score": 60000 }, "24-core Intel flagship that boosts up to 6 GHz."),
  ],
  "Graphics Cards": [
    p("MSI GeForce RTX 4060 Ventus 2X 8G", "MSI", 300, 18, { Chipset: "NVIDIA", VRAM: 8, "Boost Clock": 2460, "Power Consumption": 115, Length: 199, "Display Outputs": 4, "Performance Score": 19700, Color: "Black", RGB: "No" }, "Compact RTX 4060 for 1080p gaming with DLSS 3."),
    p("Sapphire Pulse Radeon RX 7600 8GB", "Sapphire", 260, 16, { Chipset: "AMD", VRAM: 8, "Boost Clock": 2655, "Power Consumption": 165, Length: 240, "Display Outputs": 4, "Performance Score": 16500, Color: "Black", RGB: "No" }, "Affordable 1080p graphics card from Sapphire's Pulse line."),
    p("ASUS Dual GeForce RTX 4060 Ti 16GB", "ASUS", 450, 9, { Chipset: "NVIDIA", VRAM: 16, "Boost Clock": 2535, "Power Consumption": 165, Length: 227, "Display Outputs": 4, "Performance Score": 22500, Color: "Black", RGB: "No" }, "RTX 4060 Ti with 16 GB of VRAM, good for games and AI hobby work."),
    p("Sapphire Pulse Radeon RX 7800 XT 16GB", "Sapphire", 500, 11, { Chipset: "AMD", VRAM: 16, "Boost Clock": 2430, "Power Consumption": 263, Length: 280, "Display Outputs": 4, "Performance Score": 27000, Color: "Black", RGB: "No" }, "Strong 1440p card with 16 GB of VRAM."),
    p("Gigabyte GeForce RTX 4070 SUPER WINDFORCE OC 12G", "Gigabyte", 600, 13, { Chipset: "NVIDIA", VRAM: 12, "Boost Clock": 2475, "Power Consumption": 220, Length: 261, "Display Outputs": 4, "Performance Score": 30000, Color: "Black", RGB: "No" }, "Excellent 1440p performance with DLSS 3 and efficient power use."),
    p("Sapphire Pulse Radeon RX 7900 XTX 24GB", "Sapphire", 900, 5, { Chipset: "AMD", VRAM: 24, "Boost Clock": 2500, "Power Consumption": 355, Length: 313, "Display Outputs": 4, "Performance Score": 31000, Color: "Black", RGB: "No" }, "AMD's flagship with 24 GB of VRAM for 4K gaming."),
    p("ASUS TUF Gaming GeForce RTX 4080 SUPER 16GB", "ASUS", 1000, 6, { Chipset: "NVIDIA", VRAM: 16, "Boost Clock": 2550, "Power Consumption": 320, Length: 348, "Display Outputs": 4, "Performance Score": 34500, Color: "Black", RGB: "Yes" }, "High-end 4K card with a durable TUF cooler."),
    p("ASUS TUF Gaming GeForce RTX 4090 24GB", "ASUS", 1800, 3, { Chipset: "NVIDIA", VRAM: 24, "Boost Clock": 2520, "Power Consumption": 450, Length: 348, "Display Outputs": 4, "Performance Score": 38500, Color: "Black", RGB: "Yes" }, "The fastest consumer graphics card, for 4K and heavy AI workloads."),
    p("MSI GeForce RTX 4070 Ti SUPER Ventus 3X 16G", "MSI", 800, 8, { Chipset: "NVIDIA", VRAM: 16, "Boost Clock": 2610, "Power Consumption": 285, Length: 308, "Display Outputs": 4, "Performance Score": 32000, Color: "Black", RGB: "No" }, "16 GB RTX 4070 Ti SUPER for high refresh 1440p and entry 4K."),
    p("Gigabyte Radeon RX 7700 XT Gaming OC 12G", "Gigabyte", 420, 10, { Chipset: "AMD", VRAM: 12, "Boost Clock": 2599, "Power Consumption": 245, Length: 302, "Display Outputs": 4, "Performance Score": 23500, Color: "Black", RGB: "Yes" }, "Solid 1440p card with 12 GB of VRAM and a triple-fan cooler."),
    p("XFX Speedster SWFT 210 Radeon RX 7600 XT 16GB", "XFX", 320, 12, { Chipset: "AMD", VRAM: 16, "Boost Clock": 2755, "Power Consumption": 190, Length: 247, "Display Outputs": 4, "Performance Score": 17000, Color: "Black", RGB: "No" }, "1080p card with a generous 16 GB of VRAM."),
    p("ZOTAC Gaming GeForce RTX 3060 Twin Edge 12GB", "ZOTAC", 280, 15, { Chipset: "NVIDIA", VRAM: 12, "Boost Clock": 1777, "Power Consumption": 170, Length: 224, "Display Outputs": 4, "Performance Score": 17000, Color: "Black", RGB: "No" }, "Popular 12 GB card for 1080p gaming and light AI work."),
    p("Intel Arc A750 Limited Edition", "Intel", 200, 9, { Chipset: "Intel", VRAM: 8, "Boost Clock": 2050, "Power Consumption": 225, Length: 267, "Display Outputs": 4, "Performance Score": 13500, Color: "Black", RGB: "Yes" }, "Budget 1080p card with AV1 encoding, great for streamers."),
  ],
  Motherboards: [
    p("MSI B550M PRO-VDH", "MSI", 100, 14, { Socket: "AM4", "Memory Type": "DDR4", "Form Factor": "Micro-ATX", "M2 Slots": 2, WiFi: "No" }, "Micro-ATX AM4 board with two M.2 slots."),
    p("ASRock A620M-HDV/M.2+", "ASRock", 100, 12, { Socket: "AM5", "Memory Type": "DDR5", "Form Factor": "Micro-ATX", "M2 Slots": 1, WiFi: "No" }, "Entry AM5 board, the cheapest way onto DDR5."),
    p("Gigabyte B650 AORUS ELITE AX", "Gigabyte", 220, 10, { Socket: "AM5", "Memory Type": "DDR5", "Form Factor": "ATX", "M2 Slots": 4, WiFi: "Yes" }, "Full ATX AM5 board with Wi-Fi 6E and four M.2 slots."),
    p("ASUS ROG STRIX B650E-I GAMING WIFI", "ASUS", 300, 6, { Socket: "AM5", "Memory Type": "DDR5", "Form Factor": "Mini-ITX", "M2 Slots": 2, WiFi: "Yes" }, "Premium Mini-ITX AM5 board for small builds."),
    p("MSI PRO B760M-A DDR4", "MSI", 110, 12, { Socket: "LGA1700", "Memory Type": "DDR4", "Form Factor": "Micro-ATX", "M2 Slots": 2, WiFi: "No" }, "Micro-ATX Intel board that keeps cheaper DDR4 memory."),
    p("ASUS TUF GAMING Z790-PLUS WIFI", "ASUS", 250, 8, { Socket: "LGA1700", "Memory Type": "DDR5", "Form Factor": "ATX", "M2 Slots": 4, WiFi: "Yes" }, "Z790 board for unlocked Intel CPUs, with Wi-Fi and four M.2 slots."),
    p("ASUS TUF GAMING B650-PLUS WIFI", "ASUS", 200, 10, { Socket: "AM5", "Memory Type": "DDR5", "Form Factor": "ATX", "M2 Slots": 3, WiFi: "Yes" }, "Durable AM5 board with Wi-Fi 6 and three M.2 slots."),
    p("MSI MAG B650 TOMAHAWK WIFI", "MSI", 220, 9, { Socket: "AM5", "Memory Type": "DDR5", "Form Factor": "ATX", "M2 Slots": 3, WiFi: "Yes" }, "Well-cooled AM5 board, a favourite for Ryzen gaming builds."),
    p("Gigabyte B760 AORUS ELITE AX DDR4", "Gigabyte", 180, 8, { Socket: "LGA1700", "Memory Type": "DDR4", "Form Factor": "ATX", "M2 Slots": 3, WiFi: "Yes" }, "Full ATX Intel board with Wi-Fi that keeps DDR4 memory."),
    p("ASRock B550 Steel Legend", "ASRock", 140, 9, { Socket: "AM4", "Memory Type": "DDR4", "Form Factor": "ATX", "M2 Slots": 2, WiFi: "No" }, "Full ATX AM4 board with PCIe 4.0 and a clean white-grey look."),
  ],
  Memory: [
    p("Corsair Vengeance LPX 16GB (2x8GB) DDR4-3200", "Corsair", 40, 40, { Type: "DDR4", Capacity: 16, Speed: 3200, Color: "Black", RGB: "No" }, "Low-profile DDR4 kit that fits under any cooler."),
    p("Corsair Vengeance LPX 32GB (2x16GB) DDR4-3600", "Corsair", 70, 30, { Type: "DDR4", Capacity: 32, Speed: 3600, Color: "Black", RGB: "No" }, "32 GB DDR4 kit for gaming and multitasking."),
    p("Kingston FURY Beast 16GB (2x8GB) DDR5-5600", "Kingston", 55, 35, { Type: "DDR5", Capacity: 16, Speed: 5600, Color: "Black", RGB: "No" }, "Affordable DDR5 kit for AM5 and Intel builds."),
    p("G.Skill Trident Z5 RGB 32GB (2x16GB) DDR5-6000", "G.Skill", 110, 25, { Type: "DDR5", Capacity: 32, Speed: 6000, Color: "Black", RGB: "Yes" }, "DDR5-6000, the sweet spot for Ryzen 7000, with RGB lighting."),
    p("G.Skill Trident Z5 RGB 64GB (2x32GB) DDR5-6000", "G.Skill", 200, 10, { Type: "DDR5", Capacity: 64, Speed: 6000, Color: "Black", RGB: "Yes" }, "64 GB kit for editing, 3D and virtual machines."),
    p("Corsair Vengeance RGB 32GB (2x16GB) DDR5-6000", "Corsair", 115, 20, { Type: "DDR5", Capacity: 32, Speed: 6000, Color: "Black", RGB: "Yes" }, "DDR5-6000 kit with ten-zone RGB lighting."),
    p("TeamGroup T-Force Delta RGB 32GB (2x16GB) DDR5-6000", "TeamGroup", 100, 18, { Type: "DDR5", Capacity: 32, Speed: 6000, Color: "Black", RGB: "Yes" }, "Value DDR5-6000 kit with a wide RGB light bar."),
    p("Kingston FURY Beast 32GB (2x16GB) DDR4-3200", "Kingston", 65, 25, { Type: "DDR4", Capacity: 32, Speed: 3200, Color: "Black", RGB: "No" }, "32 GB of DDR4 for AM4 and DDR4 Intel builds."),
  ],
  Storage: [
    p("Samsung 870 EVO 1TB", "Samsung", 70, 30, { Type: "SSD", Interface: "SATA", Capacity: 1000, "Read Speed": 560 }, "Reliable 2.5\" SATA SSD, a big upgrade over hard drives."),
    p("WD Blue SN580 1TB", "WD", 65, 35, { Type: "SSD", Interface: "NVMe", Capacity: 1000, "Read Speed": 4150 }, "Fast PCIe 4.0 NVMe drive at a budget price."),
    p("WD Black SN850X 2TB", "WD", 150, 18, { Type: "SSD", Interface: "NVMe", Capacity: 2000, "Read Speed": 7300 }, "High-end PCIe 4.0 NVMe drive for games and big projects."),
    p("Samsung 990 PRO 4TB", "Samsung", 320, 7, { Type: "SSD", Interface: "NVMe", Capacity: 4000, "Read Speed": 7450 }, "4 TB of top-speed PCIe 4.0 storage."),
    p("Samsung 990 EVO 1TB", "Samsung", 90, 25, { Type: "SSD", Interface: "NVMe", Capacity: 1000, "Read Speed": 5000 }, "Efficient NVMe drive that works in PCIe 4.0 and 5.0 slots."),
    p("Crucial P3 Plus 2TB", "Crucial", 120, 20, { Type: "SSD", Interface: "NVMe", Capacity: 2000, "Read Speed": 5000 }, "2 TB of PCIe 4.0 storage at a low price per GB."),
    p("Kingston NV2 1TB", "Kingston", 60, 30, { Type: "SSD", Interface: "NVMe", Capacity: 1000, "Read Speed": 3500 }, "Budget NVMe drive, much faster than any SATA SSD."),
    p("Seagate BarraCuda 2TB", "Seagate", 60, 20, { Type: "HDD", Interface: "SATA", Capacity: 2000, "Read Speed": 220 }, "3.5-inch hard drive for cheap bulk storage: photos, videos, backups."),
  ],
  "Power Supplies": [
    p("EVGA 550 BR", "EVGA", 50, 20, { Wattage: 550, Efficiency: "80+ Bronze" }, "550 W bronze unit for budget builds."),
    p("Corsair RM650e", "Corsair", 85, 22, { Wattage: 650, Efficiency: "80+ Gold" }, "Quiet, fully modular 650 W gold power supply."),
    p("Corsair RM750e", "Corsair", 100, 25, { Wattage: 750, Efficiency: "80+ Gold" }, "Fully modular 750 W gold unit, enough for most gaming PCs."),
    p("Seasonic FOCUS GX-850", "Seasonic", 130, 14, { Wattage: 850, Efficiency: "80+ Gold" }, "850 W gold power supply with a 10-year warranty."),
    p("Seasonic PRIME PX-1000", "Seasonic", 230, 6, { Wattage: 1000, Efficiency: "80+ Platinum" }, "1000 W platinum unit for high-end GPUs."),
    p("Corsair RM850x", "Corsair", 135, 14, { Wattage: 850, Efficiency: "80+ Gold" }, "Quiet, fully modular 850 W gold unit with a 10-year warranty."),
    p("MSI MAG A650BN", "MSI", 60, 20, { Wattage: 650, Efficiency: "80+ Bronze" }, "Budget 650 W bronze power supply."),
    p("be quiet! Pure Power 12 M 750W", "be quiet!", 105, 12, { Wattage: 750, Efficiency: "80+ Gold" }, "Modular 750 W gold unit with a native 12VHPWR cable."),
  ],
  Cases: [
    p("Montech AIR 100 LITE", "Montech", 50, 15, { "Supported Form Factors": ["Micro-ATX", "Mini-ITX"], "Max GPU Length": 330, "Max Cooler Height": 161, "Max Radiator Size": 240, Color: "Black", RGB: "No" }, "Compact Micro-ATX case with a mesh front for good airflow."),
    p("Phanteks XT PRO", "Phanteks", 80, 12, { "Supported Form Factors": ["ATX", "Micro-ATX", "Mini-ITX"], "Max GPU Length": 415, "Max Cooler Height": 184, "Max Radiator Size": 360, Color: "Black", RGB: "No" }, "Roomy ATX airflow case that fits almost any part."),
    p("Lian Li LANCOOL 216 RGB White", "Lian Li", 110, 9, { "Supported Form Factors": ["ATX", "Micro-ATX", "Mini-ITX"], "Max GPU Length": 392, "Max Cooler Height": 180, "Max Radiator Size": 360, Color: "White", RGB: "Yes" }, "White ATX case with two 160 mm RGB fans in front."),
    p("Cooler Master MasterBox NR200P", "Cooler Master", 100, 7, { "Supported Form Factors": ["Mini-ITX"], "Max GPU Length": 330, "Max Cooler Height": 155, "Max Radiator Size": 280, Color: "Black", RGB: "No" }, "Small form factor Mini-ITX case that still fits big GPUs."),
    p("NZXT H5 Flow", "NZXT", 95, 12, { "Supported Form Factors": ["ATX", "Micro-ATX", "Mini-ITX"], "Max GPU Length": 365, "Max Cooler Height": 165, "Max Radiator Size": 280, Color: "Black", RGB: "No" }, "Compact mid-tower with a perforated front for airflow."),
    p("Fractal Design North", "Fractal Design", 140, 8, { "Supported Form Factors": ["ATX", "Micro-ATX", "Mini-ITX"], "Max GPU Length": 355, "Max Cooler Height": 170, "Max Radiator Size": 360, Color: "Black", RGB: "No" }, "Mid-tower with a real wood front panel."),
    p("Corsair 4000D Airflow", "Corsair", 105, 14, { "Supported Form Factors": ["ATX", "Micro-ATX", "Mini-ITX"], "Max GPU Length": 360, "Max Cooler Height": 170, "Max Radiator Size": 360, Color: "Black", RGB: "No" }, "Easy-to-build airflow case with great cable management."),
    p("Lian Li O11 Dynamic EVO", "Lian Li", 160, 6, { "Supported Form Factors": ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"], "Max GPU Length": 426, "Max Cooler Height": 167, "Max Radiator Size": 360, Color: "Black", RGB: "No" }, "Dual-chamber showcase case with glass on two sides."),
  ],
  "CPU Coolers": [
    p("Thermalright Assassin X 120 Refined SE", "Thermalright", 20, 30, { Type: "Air", "Socket Support": ALL_SOCKETS, "Max TDP": 180, Height: 154, "Noise Level": 26, Color: "Black", RGB: "No" }, "Budget single-tower air cooler that beats most stock coolers."),
    p("Thermalright Peerless Assassin 120 SE", "Thermalright", 40, 25, { Type: "Air", "Socket Support": ALL_SOCKETS, "Max TDP": 260, Height: 155, "Noise Level": 26, Color: "Black", RGB: "No" }, "Dual-tower air cooler with performance close to 240 mm AIOs."),
    p("Noctua NH-L9a-AM5", "Noctua", 50, 8, { Type: "Air", "Socket Support": ["AM5"], "Max TDP": 95, Height: 37, "Noise Level": 23, Color: "Other", RGB: "No" }, "Low-profile cooler for small AM5 builds."),
    p("ARCTIC Liquid Freezer III 360", "ARCTIC", 120, 10, { Type: "Liquid", "Socket Support": ALL_SOCKETS, "Max TDP": 300, "Radiator Size": 360, "Noise Level": 22, Color: "Black", RGB: "No" }, "360 mm AIO liquid cooler for the hottest CPUs."),
    p("DeepCool AK400", "DeepCool", 35, 25, { Type: "Air", "Socket Support": ALL_SOCKETS, "Max TDP": 220, Height: 155, "Noise Level": 29, Color: "Black", RGB: "No" }, "Single-tower cooler that handles mid-range CPUs quietly."),
    p("Noctua NH-D15", "Noctua", 110, 8, { Type: "Air", "Socket Support": ALL_SOCKETS, "Max TDP": 250, Height: 165, "Noise Level": 25, Color: "Other", RGB: "No" }, "Legendary dual-tower air cooler, very quiet under load."),
    p("NZXT Kraken 240", "NZXT", 140, 7, { Type: "Liquid", "Socket Support": ALL_SOCKETS, "Max TDP": 250, "Radiator Size": 240, "Noise Level": 30, Color: "Black", RGB: "No" }, "240 mm AIO with an LCD screen on the pump."),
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
