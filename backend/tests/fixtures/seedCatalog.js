// The store's real catalog (scripts/seedData.js) in the shape the recommender works with:
// { cpu: [...], gpu: [...], ... }, each list sorted by price, like loadAllParts() returns.
// _id.toString() returns the product name, so tests can refer to parts by name.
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

// A product of the catalog by name
export const part = (slot, name) => seedCatalog[slot].find((p) => p.name === name);
