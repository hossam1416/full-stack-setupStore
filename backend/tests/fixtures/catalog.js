// A small but realistic store catalog (real parts, prices and specs) used by the tests.
// _id.toString() returns the product name, so tests can refer to parts by name.
export const P = (name, price, brand, specs) => ({ _id: { toString: () => name }, name, price, brand, specs, slug: name });
export const catalog = {
  cpu: [
    P("Ryzen 5 5600", 110, "AMD", { Socket: "AM4", Cores: 6, Threads: 12, "Boost Clock": 4.4, "Power Consumption": 65, "Integrated Graphics": "No", "Performance Score": 21500 }),
    P("Ryzen 5 8600G", 200, "AMD", { Socket: "AM5", Cores: 6, Threads: 12, "Boost Clock": 5.0, "Power Consumption": 65, "Integrated Graphics": "Yes", "Performance Score": 26500 }),
    P("Ryzen 5 7600", 190, "AMD", { Socket: "AM5", Cores: 6, Threads: 12, "Boost Clock": 5.1, "Power Consumption": 65, "Integrated Graphics": "Yes", "Performance Score": 27000 }),
    P("Ryzen 7 7800X3D", 450, "AMD", { Socket: "AM5", Cores: 8, Threads: 16, "Boost Clock": 5.0, "Power Consumption": 120, "Integrated Graphics": "Yes", "Performance Score": 34500 }),
    P("Ryzen 9 7950X", 550, "AMD", { Socket: "AM5", Cores: 16, Threads: 32, "Boost Clock": 5.7, "Power Consumption": 170, "Integrated Graphics": "Yes", "Performance Score": 63000 }),
    P("Core i5-12400F", 120, "Intel", { Socket: "LGA1700", Cores: 6, Threads: 12, "Boost Clock": 4.4, "Power Consumption": 65, "Integrated Graphics": "No", "Performance Score": 19500 }),
    P("Core i5-14600K", 300, "Intel", { Socket: "LGA1700", Cores: 14, Threads: 20, "Boost Clock": 5.3, "Power Consumption": 181, "Integrated Graphics": "Yes", "Performance Score": 39000 }),
    P("Core i7-14700K", 400, "Intel", { Socket: "LGA1700", Cores: 20, Threads: 28, "Boost Clock": 5.6, "Power Consumption": 253, "Integrated Graphics": "Yes", "Performance Score": 53000 }),
  ],
  gpu: [
    P("RTX 4060", 300, "MSI", { Chipset: "NVIDIA", VRAM: 8, "Boost Clock": 2460, "Power Consumption": 115, Length: 240, "Display Outputs": 4, "Performance Score": 19700 }),
    P("RX 7600", 260, "Sapphire", { Chipset: "AMD", VRAM: 8, "Boost Clock": 2655, "Power Consumption": 165, Length: 250, "Display Outputs": 4, "Performance Score": 16500 }),
    P("RTX 4060 Ti 16GB", 450, "ASUS", { Chipset: "NVIDIA", VRAM: 16, "Boost Clock": 2535, "Power Consumption": 165, Length: 250, "Display Outputs": 4, "Performance Score": 22500 }),
    P("RX 7800 XT", 500, "Sapphire", { Chipset: "AMD", VRAM: 16, "Boost Clock": 2430, "Power Consumption": 263, Length: 320, "Display Outputs": 4, "Performance Score": 27000 }),
    P("RTX 4070 Super", 600, "Gigabyte", { Chipset: "NVIDIA", VRAM: 12, "Boost Clock": 2475, "Power Consumption": 220, Length: 300, "Display Outputs": 4, "Performance Score": 30000 }),
    P("RX 7900 XTX", 900, "Sapphire", { Chipset: "AMD", VRAM: 24, "Boost Clock": 2500, "Power Consumption": 355, Length: 340, "Display Outputs": 4, "Performance Score": 31000 }),
    P("RTX 4080 Super", 1000, "ASUS", { Chipset: "NVIDIA", VRAM: 16, "Boost Clock": 2550, "Power Consumption": 320, Length: 330, "Display Outputs": 4, "Performance Score": 34500 }),
    P("RTX 4090", 1800, "ASUS", { Chipset: "NVIDIA", VRAM: 24, "Boost Clock": 2520, "Power Consumption": 450, Length: 357, "Display Outputs": 4, "Performance Score": 38500 }),
  ],
  motherboard: [
    P("B550M AM4", 100, "MSI", { Socket: "AM4", "Memory Type": "DDR4", "Form Factor": "Micro-ATX", "M2 Slots": 2, WiFi: "No" }),
    P("A620M AM5", 100, "ASRock", { Socket: "AM5", "Memory Type": "DDR5", "Form Factor": "Micro-ATX", "M2 Slots": 1, WiFi: "No" }),
    P("B650 WiFi AM5", 180, "Gigabyte", { Socket: "AM5", "Memory Type": "DDR5", "Form Factor": "ATX", "M2 Slots": 2, WiFi: "Yes" }),
    P("B650I ITX AM5", 230, "ASUS", { Socket: "AM5", "Memory Type": "DDR5", "Form Factor": "Mini-ITX", "M2 Slots": 2, WiFi: "Yes" }),
    P("B760M DDR4", 110, "MSI", { Socket: "LGA1700", "Memory Type": "DDR4", "Form Factor": "Micro-ATX", "M2 Slots": 2, WiFi: "No" }),
    P("Z790 WiFi", 250, "ASUS", { Socket: "LGA1700", "Memory Type": "DDR5", "Form Factor": "ATX", "M2 Slots": 4, WiFi: "Yes" }),
  ],
  ram: [
    P("16GB DDR4", 40, "Corsair", { Type: "DDR4", Capacity: 16, Speed: 3200 }),
    P("32GB DDR4", 70, "Corsair", { Type: "DDR4", Capacity: 32, Speed: 3600 }),
    P("16GB DDR5", 55, "Kingston", { Type: "DDR5", Capacity: 16, Speed: 5600 }),
    P("32GB DDR5", 95, "G.Skill", { Type: "DDR5", Capacity: 32, Speed: 6000 }),
    P("64GB DDR5", 180, "G.Skill", { Type: "DDR5", Capacity: 64, Speed: 6000 }),
  ],
  storage: [
    P("1TB SATA SSD", 55, "Samsung", { Type: "SSD", Interface: "SATA", Capacity: 1000 }),
    P("1TB NVMe", 65, "WD", { Type: "SSD", Interface: "NVMe", Capacity: 1000 }),
    P("2TB NVMe", 110, "WD", { Type: "SSD", Interface: "NVMe", Capacity: 2000 }),
    P("4TB NVMe", 230, "Samsung", { Type: "SSD", Interface: "NVMe", Capacity: 4000 }),
  ],
  psu: [
    P("550W Bronze", 50, "EVGA", { Wattage: 550, Efficiency: "80+ Bronze" }),
    P("650W Gold", 80, "Corsair", { Wattage: 650, Efficiency: "80+ Gold" }),
    P("750W Gold", 100, "Corsair", { Wattage: 750, Efficiency: "80+ Gold" }),
    P("850W Gold", 125, "Seasonic", { Wattage: 850, Efficiency: "80+ Gold" }),
    P("1000W Platinum", 200, "Seasonic", { Wattage: 1000, Efficiency: "80+ Platinum" }),
  ],
  case: [
    P("Budget mATX Black", 50, "Montech", { "Supported Form Factors": ["Micro-ATX", "Mini-ITX"], "Max GPU Length": 320, "Max Cooler Height": 160, "Max Radiator Size": 240, Color: "Black", RGB: "No" }),
    P("Airflow ATX Black", 80, "Phanteks", { "Supported Form Factors": ["ATX", "Micro-ATX", "Mini-ITX"], "Max GPU Length": 400, "Max Cooler Height": 170, "Max Radiator Size": 360, Color: "Black", RGB: "No" }),
    P("RGB ATX White", 110, "Lian Li", { "Supported Form Factors": ["ATX", "Micro-ATX", "Mini-ITX"], "Max GPU Length": 410, "Max Cooler Height": 167, "Max Radiator Size": 360, Color: "White", RGB: "Yes" }),
    P("SFF ITX Black", 120, "Cooler Master", { "Supported Form Factors": ["Mini-ITX"], "Max GPU Length": 336, "Max Cooler Height": 72, "Max Radiator Size": 0, Color: "Black", RGB: "No" }),
  ],
  cooler: [
    P("Basic Air", 25, "Thermalright", { Type: "Air", "Socket Support": ["AM4", "AM5", "LGA1700"], "Max TDP": 150, Height: 155, "Noise Level": 30 }),
    P("Tower Air", 45, "Thermalright", { Type: "Air", "Socket Support": ["AM4", "AM5", "LGA1700"], "Max TDP": 260, Height: 158, "Noise Level": 26 }),
    P("Low Profile", 50, "Noctua", { Type: "Air", "Socket Support": ["AM5", "LGA1700"], "Max TDP": 95, Height: 70, "Noise Level": 23 }),
    P("360mm AIO", 120, "Arctic", { Type: "Liquid", "Socket Support": ["AM4", "AM5", "LGA1700"], "Max TDP": 300, Height: 0, "Radiator Size": 360, "Noise Level": 22 }),
  ],
};

