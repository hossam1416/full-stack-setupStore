import mongoose from "mongoose";
import slugify from "slugify";

// Top-level shop group: "PC Parts", "Prebuilt PCs", "Furniture", "Phones"...
const sectionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    // Shown on the section card of the shop landing page
    image: {
      type: String,
      trim: true,
      default: "",
    },
    // Lower number shows first on the shop page
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

sectionSchema.pre("validate", function () {
  if (this.isModified("name") || !this.slug) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
});

const Section = mongoose.model("Section", sectionSchema);

export default Section;
