import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Section from "../models/Section.js";
import Cart from "../models/Cart.js";
import User from "../models/User.js";
import Build from "../models/Build.js";
import { BUILDER_SLOTS } from "../utils/builderSlots.js";
import { findBySlugOrId } from "../utils/findBySlugOrId.js";
import { getSpecsError, getProductFieldsError } from "../utils/productValidation.js";

// ?sort= options. _id breaks ties, so pages never repeat or skip a product
const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  name: { name: 1, _id: 1 },
  best_selling: { sold: -1, _id: 1 },
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "AMD,Intel" or ?brand=AMD&brand=Intel  ->  ["AMD", "Intel"]
const parseList = (value) => {
  const parts = (Array.isArray(value) ? value : [value])
    .filter((v) => typeof v === "string")
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter(Boolean);

  return [...new Set(parts)].slice(0, 20);
};

// Turns two query values into { $gte, $lte }, or null when both are empty or invalid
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

// Reads spec filters ONLY for specs the category defines,
// so the client can never query arbitrary fields:
//   specs.Socket=AM5,AM4   select/text -> any of these values
//   specs.Cores.min=8      number      -> lower bound
//   specs.Cores.max=16     number      -> upper bound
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

// Which products a list or filter request covers:
//   ?category=processors  -> that category (and its spec filters apply)
//   ?section=pc-parts     -> every category of the section (no spec filters)
//   neither               -> all products
// Returns { match, category, section }, or null when the category / section doesn't exist.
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

// Empty or blank image URLs are dropped
const cleanImages = (images) =>
  images.map((url) => url.trim()).filter(Boolean);

// GET /api/products: search, filters, sort and pages (see README for every param)
export const getProducts = async (req, res) => {
  const { search, category, section, brand, minPrice, maxPrice, inStock, page, limit, sort } =
    req.query;

  const scope = await resolveScope({ category, section });

  // Unknown category or section: an empty result, not every product
  if (!scope) {
    return res.status(200).json({ products: [], total: 0, currentPage: 1, totalPages: 0 });
  }

  const filter = { ...scope.match };

  if (typeof search === "string" && search.trim()) {
    const regex = { $regex: escapeRegex(search.trim()), $options: "i" };
    filter.$or = [{ name: regex }, { brand: regex }];
  }

  // Spec filters only exist inside one category
  if (scope.category) {
    Object.assign(filter, buildSpecFilter(req.query, scope.category.specifications));
  }

  // Exact brand match, case-insensitive ("amd" finds "AMD")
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

// GET /api/products/filters?category=processors  (or ?section=pc-parts)
// What the shop's filter sidebar can offer: brands and price range for both,
// plus the spec filters for a category.
export const getProductFilters = async (req, res) => {
  const scope = req.query.category || req.query.section ? await resolveScope(req.query) : null;

  if (!scope) {
    return res.status(400).json({ message: "Please provide a valid category or section" });
  }

  const { category, section } = scope;
  const specs = category?.specifications ?? [];

  // $facet runs several groupings over the same products in ONE query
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

  // Facet keys are spec0, spec1... because spec names may contain spaces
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
            // A multiselect value is a list: $unwind counts each item on its own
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

    // Skip specs no product has filled in, so the shop never shows an empty filter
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

// GET /api/products/:slug
export const getProductBySlug = async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).populate("category");

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  res.status(200).json(product);
};

// POST /api/products  { name, description, price, category, brand?, specs?, images?, stock? }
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

// PUT /api/products/:id: only the fields sent are changed
export const updateProduct = async (req, res) => {
  const body = req.body ?? {};
  const { name, description, price, category, brand, specs, images, stock } = body;

  const fieldsError = getProductFieldsError(body, { partial: true });
  if (fieldsError) return res.status(400).json({ message: fieldsError });

  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  // Whenever the category or the specs change, specs must match the category rules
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

// DELETE /api/products/:id
// Also removes it from carts, favorites and saved builds. Orders keep their own copy.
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
