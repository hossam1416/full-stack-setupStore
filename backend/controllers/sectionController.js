import Section from "../models/Section.js";
import Category from "../models/Category.js";

export const getSections = async (req, res) => {
  const sections = await Section.find().sort({ order: 1, name: 1 });
  res.status(200).json(sections);
};

export const createSection = async (req, res) => {
  const { name, description, image, order } = req.body ?? {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ message: "Please provide section name" });
  }

  const section = await Section.create({
    name: name.trim(),
    description,
    image,
    order,
  });

  res.status(201).json(section);
};

export const updateSection = async (req, res) => {
  const { name, description, image, order } = req.body ?? {};

  const section = await Section.findById(req.params.id);

  if (!section) {
    return res.status(404).json({ message: "Section not found" });
  }

  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Invalid section name" });
    }
    section.name = name.trim();
  }

  if (description !== undefined) section.description = description;
  if (image !== undefined) section.image = image;
  if (order !== undefined) section.order = order;

  const updatedSection = await section.save();
  res.status(200).json(updatedSection);
};

export const deleteSection = async (req, res) => {
  const section = await Section.findById(req.params.id);

  if (!section) {
    return res.status(404).json({ message: "Section not found" });
  }

  const categoriesCount = await Category.countDocuments({
    section: section._id,
  });

  if (categoriesCount > 0) {
    return res.status(400).json({
      message: `Cannot delete this section: ${categoriesCount} category(ies) still use it`,
    });
  }

  await section.deleteOne();

  res.status(200).json({ message: "Section deleted successfully" });
};
