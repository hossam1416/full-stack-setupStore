import Section from "../models/Section.js";
import Category from "../models/Category.js";

// GET /api/sections: every section, in the shop's order
export const getSections = async (req, res) => {
  const sections = await Section.find().sort({ order: 1, name: 1 });
  res.status(200).json(sections);
};

// POST /api/sections  { name, description?, image?, order? }
export const createSection = async (req, res) => {
  const { name, description, image, order } = req.body ?? {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ message: "Please provide section name" });
  }

  // A duplicate name throws code 11000, which the error middleware turns into 409
  const section = await Section.create({
    name: name.trim(),
    description,
    image,
    order,
  });

  res.status(201).json(section);
};

// PUT /api/sections/:id: only the fields sent are changed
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

// DELETE /api/sections/:id
export const deleteSection = async (req, res) => {
  const section = await Section.findById(req.params.id);

  if (!section) {
    return res.status(404).json({ message: "Section not found" });
  }

  // A section that still has categories can't be deleted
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
