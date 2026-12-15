import mongoose from "mongoose";
import slugify from "slugify";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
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
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    brand: {
      type: String,
      trim: true,
    },
    // like { Socket: "AM5", Cores: 8 }
    specs: {
      type: Object,
      default: () => ({}),
    },
    images: {
      type: [String],
      default: [],
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    sold: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

productSchema.index({ category: 1, price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ sold: -1 });

// if the slug is used, add -2, -3...
productSchema.pre("validate", async function () {
  if (!this.isModified("name") && this.slug) return;

  const base = slugify(this.name, { lower: true, strict: true });
  let slug = base;
  let counter = 1;

  while (await this.constructor.exists({ slug, _id: { $ne: this._id } })) {
    counter += 1;
    slug = `${base}-${counter}`;
  }

  this.slug = slug;
});

const Product = mongoose.model("Product", productSchema);

export default Product;
