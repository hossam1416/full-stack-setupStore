import mongoose from "mongoose";
import slugify from "slugify";
import { BUILDER_SLOTS } from "../utils/builderSlots.js";
import { BUILDER_SPECS } from "../utils/builderSpecs.js";

// One specification a category defines, e.g. { name: "Socket", type: "select", options: ["AM4", "AM5"] }
const specificationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Specification name is required"],
      trim: true,
      // The name becomes a MongoDB path (specs.<name>), where "." means nesting
      // and a leading "$" means an operator
      validate: {
        validator: (n) => !n.includes(".") && !n.startsWith("$"),
        message: 'Specification name cannot contain "." or start with "$"',
      },
    },
    type: {
      type: String,
      required: true,
      enum: {
        // multiselect stores a list, e.g. a cooler's sockets: ["AM4", "AM5"]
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

// A select or multiselect spec without options can never be filled in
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
    // Shown on the category tile of the dashboard ("" = an icon instead)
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
    // Which PC builder slot this category fills, or null for non-builder
    // categories such as furniture or phones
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
        // Product specs are stored by name, so two specs with the same name would collide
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

// "Categories of this section" on the shop page
categorySchema.index({ section: 1, name: 1 });

// Only one category per builder slot. The partial filter skips null,
// so any number of categories can have no slot.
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

// Linked to a builder slot: make sure every spec the builder engine reads exists,
// with the right type. Runs on every save, so required specs can't be removed.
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

    // "socket" -> "Socket": the engine reads the exact name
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
