// Loading PC builder parts from the database.
// The slot of a product always comes from its category's builderSlot.
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import { BUILDER_SLOTS } from "./builderSlots.js";
import { httpError } from "./httpError.js";

// The products the user picked, checked to sit in the right slot:
// a product in the "cpu" slot must come from the category whose builderSlot is "cpu".
// Input:  { cpu: "<id>", ram: "<id>", ... }   (unknown keys are ignored)
// Output: { cpu: <Product>, ram: <Product>, ... }
export const loadSelectedParts = async (components) => {
  const selected = {};
  for (const slot of BUILDER_SLOTS) {
    if (components?.[slot]) selected[slot] = components[slot];
  }

  const products = await Product.find({
    _id: { $in: Object.values(selected) },
  }).populate("category", "builderSlot");

  const productById = new Map(products.map((p) => [p._id.toString(), p]));

  const result = {};
  for (const [slot, id] of Object.entries(selected)) {
    const product = productById.get(String(id));

    if (!product) {
      throw httpError(400, `${slot} product not found`);
    }
    if (product.category?.builderSlot !== slot) {
      throw httpError(400, `"${product.name}" cannot be used as ${slot}`);
    }

    result[slot] = product;
  }

  return result;
};

// Every in-stock part of every slot, for the recommendation engine.
// Output: { cpu: [...], gpu: [...], ... }, each list sorted by price (cheapest first)
export const loadAllParts = async () => {
  const categories = await Category.find({ builderSlot: { $ne: null } })
    .select("builderSlot")
    .lean();

  const slotByCategory = new Map(
    categories.map((c) => [c._id.toString(), c.builderSlot]),
  );

  const products = await Product.find({
    category: { $in: categories.map((c) => c._id) },
    stock: { $gt: 0 },
  })
    .select("name slug price images brand specs category stock")
    .lean();

  const parts = Object.fromEntries(BUILDER_SLOTS.map((slot) => [slot, []]));
  for (const product of products) {
    parts[slotByCategory.get(product.category.toString())]?.push(product);
  }
  for (const slot of BUILDER_SLOTS) parts[slot].sort((a, b) => a.price - b.price);

  return parts;
};
