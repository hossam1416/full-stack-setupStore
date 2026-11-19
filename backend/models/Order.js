import mongoose from "mongoose";

export const ORDER_STATUSES = ["pending", "shipped", "delivered", "cancelled"];

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    // Price, name and image at the time of purchase, so old orders stay
    // correct after the product is edited or deleted
    priceAtPurchase: {
      type: Number,
      required: true,
      min: 0,
    },
    nameAtPurchase: {
      type: String,
      trim: true,
    },
    imageAtPurchase: {
      type: String,
    },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
    },
    // 0 = free delivery. Older orders don't have it (read as 0)
    deliveryFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Items + delivery fee
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "pending",
    },
    shippingAddress: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true },
);

// "My orders" list and the admin list, both newest first
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
