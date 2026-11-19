import { api } from "./api";
import { categoryService } from "./categoryService";

// The order a PC is built in. Builder categories are listed this way
// (Processors before CPU Coolers), the others alphabetically after them.
const BUILD_ORDER = ["cpu", "gpu", "motherboard", "ram", "storage", "psu", "case", "cooler"];

const rank = (category) => {
  const i = BUILD_ORDER.indexOf(category.builderSlot);
  return i === -1 ? BUILD_ORDER.length : i;
};

const byBuildOrder = (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name);

async function loadSectionsWithCategories() {
  const [sections, categories] = await Promise.all([api.get("/sections"), categoryService.list()]);
  return sections.map((section) => ({
    ...section,
    categories: categories.filter((c) => c.section?._id === section._id).sort(byBuildOrder),
  }));
}

// The header menu, the mobile menu and the dashboard all need the sections.
// The first call starts the request; every other call gets the same answer instead of
// sending its own. A failed request is forgotten so the next call tries again.
// The data refreshes when the page is reloaded.
let cached = null;

// Top-level shop groups (PC Parts, Prebuilt PCs, Furniture...). Public.
export const sectionService = {
  list: () => api.get("/sections"), // sorted by `order`, not cached (the admin page needs fresh data)

  // Admin only. data: { name, description, image, order }
  create: (data) => api.post("/sections", data),
  update: (id, data) => api.put(`/sections/${id}`, data),
  remove: (id) => api.delete(`/sections/${id}`), // refused while categories use it

  // Every section (sorted by `order`) with its categories.
  // -> [{ ...section, categories: [...] }]
  listWithCategories() {
    cached ??= loadSectionsWithCategories().catch((error) => {
      cached = null;
      throw error;
    });
    return cached;
  },
};
