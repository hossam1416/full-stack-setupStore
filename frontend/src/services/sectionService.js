import { api } from "./api";
import { categoryService } from "./categoryService";

// same order as the builder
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

// the menu and the dashboard need the sections, so we send one request and share it
let cached = null;

export const sectionService = {
  list: () => api.get("/sections"), // not cached, the admin needs new data

  create: (data) => api.post("/sections", data),
  update: (id, data) => api.put(`/sections/${id}`, data),
  remove: (id) => api.delete(`/sections/${id}`),

  listWithCategories() {
    cached ??= loadSectionsWithCategories().catch((error) => {
      cached = null;
      throw error;
    });
    return cached;
  },
};
