import mongoose from "mongoose";

// finds a section or category by id, slug or name
export const findBySlugOrId = async (Model, input) => {
  if (typeof input !== "string" || !input.trim()) return null;

  const value = input.trim();

  if (mongoose.Types.ObjectId.isValid(value)) {
    return Model.findById(value);
  }

  return Model.findOne({ $or: [{ slug: value.toLowerCase() }, { name: value }] });
};
