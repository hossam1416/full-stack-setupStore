// the catalog of seedData.js grouped by slot, the id of a product is its name
import { CATEGORIES, PRODUCTS } from "../../scripts/seedData.js";
import { BUILDER_SLOTS } from "../../utils/builderSlots.js";

const slotOf = Object.fromEntries(
  CATEGORIES.filter((c) => c.builderSlot).map((c) => [c.name, c.builderSlot]),
);

export const seedCatalog = Object.fromEntries(BUILDER_SLOTS.map((slot) => [slot, []]));

for (const [categoryName, products] of Object.entries(PRODUCTS)) {
  const slot = slotOf[categoryName];
  if (!slot) continue;
  for (const product of products) {
    seedCatalog[slot].push({ ...product, _id: { toString: () => product.name }, slug: product.name });
  }
}

for (const slot of BUILDER_SLOTS) seedCatalog[slot].sort((a, b) => a.price - b.price);

export const part = (slot, name) => seedCatalog[slot].find((p) => p.name === name);
