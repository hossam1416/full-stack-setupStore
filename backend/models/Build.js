import mongoose from "mongoose";
import { BUILDER_SLOTS } from "../utils/builderSlots.js";

// one field for every part: { cpu, motherboard, ... }
const components = Object.fromEntries(
  BUILDER_SLOTS.map((slot) => [
    slot,
    { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
  ]),
);

const buildSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    components,
    totalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

const Build = mongoose.model("Build", buildSchema);

export default Build;
