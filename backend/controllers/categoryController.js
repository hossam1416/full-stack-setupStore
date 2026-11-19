import Category from "../models/Category.js";
import Product from "../models/Product.js";
import Section from "../models/Section.js";
import { findBySlugOrId } from "../utils/findBySlugOrId.js";
import { getSpecsError } from "../utils/productValidation.js";

const resolveSection = (input) => findBySlugOrId(Section, input);

// Lists the products whose specs no longer fit the category's specifications
// (e.g. after the admin changed a spec type or removed an option)
const findBrokenProducts = async (category) => {
  const products = await Product.find({ category: category._id })
    .select("name specs")
    .lean();

  return products
    .map((p) => ({ name: p.name, error: getSpecsError(p.specs ?? {}, category.specifications) }))
    .filter((p) => p.error);
};

// GET /api/categories, optionally filtered:
//   ?section=pc-parts   categories of one section (slug or id)
//   ?builderSlot=cpu    the category linked to a PC builder slot
export const getCategories = async (req, res) => {
  const { section, builderSlot } = req.query;
  const filter = {};

  if (section) {
    const sectionDoc = await resolveSection(section);
    // Unknown section: an empty list, not every category
    if (!sectionDoc) return res.status(200).json([]);
    filter.section = sectionDoc._id;
  }

  if (typeof builderSlot === "string" && builderSlot) {
    filter.builderSlot = builderSlot;
  }

  const categories = await Category.find(filter)
    .sort({ name: 1 })
    .populate("section", "name slug");

  res.status(200).json(categories);
};

// POST /api/categories  { name, section, builderSlot?, description?, image?, specifications? }
export const createCategory = async (req, res) => {
  const {
    name,
    description,
    image = "",
    section,
    builderSlot = null,
    specifications = [],
  } = req.body ?? {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ message: "Please provide category name" });
  }

  if (typeof image !== "string") {
    return res.status(400).json({ message: "Image must be a URL" });
  }

  const sectionDoc = await resolveSection(section);
  if (!sectionDoc) {
    return res.status(400).json({ message: "Section not found" });
  }

  if (!Array.isArray(specifications)) {
    return res.status(400).json({ message: "Specifications must be an array" });
  }

  // The model validates builderSlot and each specification (type, options, unique names).
  // A duplicate name or builder slot throws code 11000, which the error middleware turns into 409
  const category = await Category.create({
    name: name.trim(),
    description,
    image,
    section: sectionDoc._id,
    builderSlot,
    specifications,
  });

  res.status(201).json(category);
};

// PUT /api/categories/:id: only the fields sent are changed.
// A spec change that would break existing products is refused, naming them.
export const updateCategory = async (req, res) => {
  const { name, description, image, section, builderSlot, specifications } =
    req.body ?? {};

  const category = await Category.findById(req.params.id);

  if (!category) {
    return res.status(404).json({ message: "Category not found" });
  }

  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Invalid category name" });
    }
    category.name = name.trim();
  }

  // undefined means "leave as is", so an empty string can clear the description
  if (description !== undefined) {
    category.description = description;
  }

  // Same for the image: "" removes it (the tile shows an icon)
  if (image !== undefined) {
    if (typeof image !== "string") {
      return res.status(400).json({ message: "Image must be a URL" });
    }
    category.image = image;
  }

  if (section !== undefined) {
    const sectionDoc = await resolveSection(section);
    if (!sectionDoc) {
      return res.status(400).json({ message: "Section not found" });
    }
    category.section = sectionDoc._id;
  }

  // null removes the link to the builder
  if (builderSlot !== undefined) {
    category.builderSlot = builderSlot;
  }

  if (specifications !== undefined) {
    if (!Array.isArray(specifications)) {
      return res
        .status(400)
        .json({ message: "Specifications must be an array" });
    }
    category.specifications = specifications;
  }

  if (specifications !== undefined || builderSlot !== undefined) {
    // validate() runs the model hooks first, so the builder specs are already added here
    await category.validate();

    const broken = await findBrokenProducts(category);
    if (broken.length) {
      const examples = broken
        .slice(0, 3)
        .map((p) => `"${p.name}": ${p.error}`)
        .join("; ");

      return res.status(400).json({
        message: `This change breaks ${broken.length} product(s). Update them first. ${examples}`,
      });
    }
  }

  const updatedCategory = await category.save();
  res.status(200).json(updatedCategory);
};

// DELETE /api/categories/:id: refused while products use it
export const deleteCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    return res.status(404).json({ message: "Category not found" });
  }

  const productsCount = await Product.countDocuments({
    category: category._id,
  });

  if (productsCount > 0) {
    return res.status(400).json({
      message: `Cannot delete this category: ${productsCount} product(s) still use it`,
    });
  }

  await category.deleteOne();

  res.status(200).json({ message: "Category deleted successfully" });
};
