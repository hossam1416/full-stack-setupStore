import Category from "../models/Category.js";
import Product from "../models/Product.js";
import Section from "../models/Section.js";
import { findBySlugOrId } from "../utils/findBySlugOrId.js";
import { getSpecsError } from "../utils/productValidation.js";

const resolveSection = (input) => findBySlugOrId(Section, input);

// products that don't match the specs of the category anymore
const findBrokenProducts = async (category) => {
  const products = await Product.find({ category: category._id })
    .select("name specs")
    .lean();

  return products
    .map((p) => ({ name: p.name, error: getSpecsError(p.specs ?? {}, category.specifications) }))
    .filter((p) => p.error);
};

export const getCategories = async (req, res) => {
  const { section, builderSlot } = req.query;
  const filter = {};

  if (section) {
    const sectionDoc = await resolveSection(section);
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

  // "" is allowed, so the admin can clear the description
  if (description !== undefined) {
    category.description = description;
  }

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
    // runs the model hooks before checking the products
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
