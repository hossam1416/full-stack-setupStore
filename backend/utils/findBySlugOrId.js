import mongoose from "mongoose";

// Finds a document by id, slug or exact name, so the client can send whichever it has.
// Works for every model with name + slug (Category, Section).
// Returns null for anything that is not a non-empty string (repeated query params arrive as arrays).
export const findBySlugOrId = async (Model, input) => {
  if (typeof input !== "string" || !input.trim()) return null;

  const value = input.trim();

  if (mongoose.Types.ObjectId.isValid(value)) {
    return Model.findById(value);
  }

  return Model.findOne({ $or: [{ slug: value.toLowerCase() }, { name: value }] });
};
