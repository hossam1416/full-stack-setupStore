import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Section from "../models/Section.js";
import Cart from "../models/Cart.js";
import User from "../models/User.js";
import Build from "../models/Build.js";
import { BUILDER_SLOTS } from "../utils/builderSlots.js";
import { findBySlugOrId } from "../utils/findBySlugOrId.js";
import { getSpecsError, getProductFieldsError } from "../utils/productValidation.js";

// _id is for products with the same price or date, so they keep the same order
const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  name: { name: 1, _id: 1 },
  best_selling: { sold: -1, _id: 1 },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "AMD,Intel" to ["AMD", "Intel"]
const parseList = (value) => {
  const parts = (Array.isArray(value) ? value : [value])
    .filter((v) => typeof v === "string")
    // flatMap gives one list instead of a list inside a list
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter(Boolean);

  return [...new Set(parts)].slice(0, 20);
};

// min and max to { $gte, $lte }, or null if both are empty
const rangeFilter = (min, max) => {
  const toNumber = (v) =>
    typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))
      ? Number(v)
      : undefined;

  const range = {};
  if (toNumber(min) !== undefined) range.$gte = toNumber(min);
  if (toNumber(max) !== undefined) range.$lte = toNumber(max);

  return Object.keys(range).length ? range : null;
};

// we loop on the category specs, so the user can't filter by any other field
const buildSpecFilter = (query, specifications) => {
  const filter = {};

  for (const spec of specifications) {
    const key = `specs.${spec.name}`;

    if (spec.type === "number") {
      const range = rangeFilter(query[`${key}.min`], query[`${key}.max`]);
      if (range) filter[key] = range;
    } else {
      const values = parseList(query[key]);
      if (values.length) filter[key] = { $in: values };
    }
  }

  return filter;
};

const resolveCategory = (input) => findBySlugOrId(Category, input);

// products of one category, a whole section, or everything
const resolveScope = async ({ category, section }) => {
  if (category) {
    const categoryDoc = await resolveCategory(category);
    return categoryDoc && { match: { category: categoryDoc._id }, category: categoryDoc };
  }

  if (section) {
    const sectionDoc = await findBySlugOrId(Section, section);
    if (!sectionDoc) return null;
    const ids = await Category.find({ section: sectionDoc._id }).distinct("_id");
    return { match: { category: { $in: ids } }, section: sectionDoc };
  }

  return { match: {} };
};

const cleanImages = (images) =>
  images.map((url) => url.trim()).filter(Boolean);

export const getProducts = async (req, res) => {
  const { search, category, section, brand, minPrice, maxPrice, inStock, page, limit, sort } =
    req.query;

  const scope = await resolveScope({ category, section });

  // wrong category: return nothing instead of all products
  if (!scope) {
    return res.status(200).json({ products: [], total: 0, currentPage: 1, totalPages: 0 });
  }

  const filter = { ...scope.match };

  if (typeof search === "string" && search.trim()) {
    const regex = { $regex: escapeRegex(search.trim()), $options: "i" };
    filter.$or = [{ name: regex }, { brand: regex }];
  }

  if (scope.category) {
    Object.assign(filter, buildSpecFilter(req.query, scope.category.specifications));
  }

  const brands = parseList(brand);
  if (brands.length) {
    filter.brand = {
      $in: brands.map((b) => new RegExp(`^${escapeRegex(b)}$`, "i")),
    };
  }

  const price = rangeFilter(minPrice, maxPrice);
  if (price) filter.price = price;

  if (inStock === "true") filter.stock = { $gt: 0 };

  const currentPage = Math.max(parseInt(page) || 1, 1);
  const pageLimit = Math.min(Math.max(parseInt(limit) || 10, 1), 100);
  const skip = (currentPage - 1) * pageLimit;

  const sortBy = SORTS[sort] || SORTS.newest;

  // run the two queries together, it's faster
  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sortBy)
      .skip(skip)
      .limit(pageLimit)
      .populate("category"),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    products,
    total,
    currentPage,
    totalPages: Math.ceil(total / pageLimit),
  });
};

export const getProductFilters = async (req, res) => {
  const scope = req.query.category || req.query.section ? await resolveScope(req.query) : null;

  if (!scope) {
    return res.status(400).json({ message: "Please provide a valid category or section" });
  }

  const { category, section } = scope;
  const specs = category?.specifications ?? [];

  // $facet: many calculations in one query
  const facets = {
    brands: [
      { $match: { brand: { $nin: [null, ""] } } },
      { $group: { _id: "$brand", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ],
    price: [
      {
        $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } },
      },
    ],
  };

  // spec names can have spaces, so we use spec0, spec1... as keys
  specs.forEach((spec, i) => {
    const path = `specs.${spec.name}`;

    facets[`spec${i}`] =
      spec.type === "number"
        ? [
            { $match: { [path]: { $type: "number" } } },
            {
              $group: {
                _id: null,
                min: { $min: `$${path}` },
                max: { $max: `$${path}` },
              },
            },
          ]
        : [
            // $unwind splits the list so every value is counted
            ...(spec.type === "multiselect" ? [{ $unwind: `$${path}` }] : []),
            { $match: { [path]: { $nin: [null, ""] } } },
            { $group: { _id: `$${path}`, count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ];
  });

  const [result] = await Product.aggregate([{ $match: scope.match }, { $facet: facets }]);

  const specFilters = [];

  specs.forEach((spec, i) => {
    const data = result[`spec${i}`];

    // skip specs that no product uses
    if (data.length === 0) return;

    const item = { name: spec.name, type: spec.type, unit: spec.unit };

    if (spec.type === "number") {
      item.min = data[0].min;
      item.max = data[0].max;
    } else {
      item.values = data.map((d) => ({ value: d._id, count: d.count }));
    }

    specFilters.push(item);
  });

  res.status(200).json({
    category: category ? { _id: category._id, name: category.name, slug: category.slug } : null,
    section: section ? { _id: section._id, name: section.name, slug: section.slug } : null,
    brands: result.brands.map((b) => ({ value: b._id, count: b.count })),
    price: {
      min: result.price[0]?.min ?? 0,
      max: result.price[0]?.max ?? 0,
    },
    specs: specFilters,
  });
};

export const getProductBySlug = async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).populate("category");

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  res.status(200).json(product);
};

export const createProduct = async (req, res) => {
  const body = req.body ?? {};
  const { name, description, price, category, brand, specs = {}, images = [], stock = 0 } = body;

  const fieldsError = getProductFieldsError(body);
  if (fieldsError) return res.status(400).json({ message: fieldsError });

  const categoryDoc = await resolveCategory(category);
  if (!categoryDoc) {
    return res.status(400).json({ message: "Category not found" });
  }

  const specsError = getSpecsError(specs, categoryDoc.specifications);
  if (specsError) return res.status(400).json({ message: specsError });

  const product = await Product.create({
    name: name.trim(),
    description: description.trim(),
    price,
    category: categoryDoc._id,
    brand: brand?.trim(),
    specs,
    images: cleanImages(images),
    stock,
  });

  res.status(201).json(product);
};

export const updateProduct = async (req, res) => {
  const body = req.body ?? {};
  const { name, description, price, category, brand, specs, images, stock } = body;

  const fieldsError = getProductFieldsError(body, { partial: true });
  if (fieldsError) return res.status(400).json({ message: fieldsError });

  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  // check the specs again if the category changed
  if (category !== undefined || specs !== undefined) {
    const targetCategory =
      category !== undefined
        ? await resolveCategory(category)
        : await Category.findById(product.category);

    if (!targetCategory) {
      return res.status(400).json({ message: "Category not found" });
    }

    const nextSpecs = specs ?? product.specs ?? {};
    const specsError = getSpecsError(nextSpecs, targetCategory.specifications);
    if (specsError) return res.status(400).json({ message: specsError });

    product.category = targetCategory._id;
    product.specs = nextSpecs;
  }

  if (name !== undefined) product.name = name.trim();
  if (description !== undefined) product.description = description.trim();
  if (price !== undefined) product.price = price;
  if (stock !== undefined) product.stock = stock;
  if (brand !== undefined) product.brand = brand.trim();
  if (images !== undefined) product.images = cleanImages(images);

  const updatedProduct = await product.save();

  res.status(200).json(updatedProduct);
};

// remove it from carts, favorites and builds too
export const deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  const id = product._id;

  await Promise.all([
    Cart.updateMany({ "items.product": id }, { $pull: { items: { product: id } } }),
    User.updateMany({ favorites: id }, { $pull: { favorites: id } }),
    ...BUILDER_SLOTS.map((slot) =>
      Build.updateMany(
        { [`components.${slot}`]: id },
        { $unset: { [`components.${slot}`]: "" } },
      ),
    ),
  ]);

  await product.deleteOne();

  res.status(200).json({ message: "Product deleted successfully" });
};
