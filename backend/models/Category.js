import mongoose from "mongoose";
import slugify from "slugify";
import { BUILDER_SLOTS } from "../utils/builderSlots.js";
import { BUILDER_SPECS } from "../utils/builderSpecs.js";

const specificationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Specification name is required"],
      trim: true,
      // "." and "$" have a special meaning in MongoDB field names
      validate: {
        validator: (n) => !n.includes(".") && !n.startsWith("$"),
        message: 'Specification name cannot contain "." or start with "$"',
      },
    },
    type: {
      type: String,
      required: true,
      enum: {
        values: ["text", "number", "select", "multiselect"],
        message:
          "Specification type must be text, number, select or multiselect",
      },
    },
    unit: {
      type: String,
      default: "",
      trim: true,
    },
    options: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    compare: {
      type: String,
      enum: {
        values: ["higher", "lower", "none"],
        message: "Specification compare must be higher, lower or none",
      },
      default: "none",
    },
  },
  { _id: false },
);

specificationSchema.path("options").validate(function (options) {
  return !["select", "multiselect"].includes(this.type) || options.length > 0;
}, "A select specification needs at least one option");

const categorySchema = new mongoose.Schema(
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
    },
    image: {
      type: String,
      trim: true,
      default: "",
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Section",
      required: [true, "Category must belong to a section"],
    },
    // which part of the PC builder this category is for, null if none
    builderSlot: {
      type: String,
      enum: {
        values: BUILDER_SLOTS,
        message: "Invalid builder slot",
      },
      default: null,
    },
    specifications: {
      type: [specificationSchema],
      default: [],
      validate: {
        validator: (specs) => {
          const names = specs.map((s) => s.name.toLowerCase());
          return new Set(names).size === names.length;
        },
        message: "Specification names must be unique",
      },
    },
  },
  { timestamps: true },
);

categorySchema.index({ section: 1, name: 1 });

// one category per slot, null is not counted
categorySchema.index(
  { builderSlot: 1 },
  { unique: true, partialFilterExpression: { builderSlot: { $type: "string" } } },
);

categorySchema.pre("validate", function () {
  if (this.isModified("name") || !this.slug) {
    this.slug = slugify(this.name, {
      lower: true,
      strict: true,
    });
  }
});

// add the specs that the builder needs if the admin didn't add them
categorySchema.pre("validate", function () {
  if (!this.builderSlot) return;

  for (const required of BUILDER_SPECS[this.builderSlot] ?? []) {
    const existing = this.specifications.find(
      (s) => s.name.toLowerCase() === required.name.toLowerCase(),
    );

    if (!existing) {
      this.specifications.push(required);
      continue;
    }

    if (existing.name !== required.name) existing.name = required.name;

    if (existing.type !== required.type) {
      this.invalidate(
        "specifications",
        `"${required.name}" must be of type ${required.type} for the ${this.builderSlot} slot`,
      );
    }
  }
});

const Category = mongoose.model("Category", categorySchema);

export default Category;
