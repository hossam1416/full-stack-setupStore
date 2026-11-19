import mongoose from "mongoose";
import Order, { ORDER_STATUSES } from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import { httpError } from "../utils/httpError.js";

const LOW_STOCK = 10; // the dashboard lists products with less than this in stock

// Delivery costs 3 JOD, free from 100 JOD of items (the cart page shows the same rule)
const DELIVERY_FEE = 3;
const FREE_DELIVERY_FROM = 100;
const deliveryFeeFor = (itemsTotal) => (itemsTotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE);

// Puts the items of a cancelled order back in stock (and takes back the sale)
const restoreStock = async (items, session) => {
  await Product.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.product },
        update: { $inc: { stock: item.quantity, sold: -item.quantity } },
      },
    })),
    { session },
  );
};

// POST /api/orders  { shippingAddress }: turns the cart into an order.
// Taking the stock, creating the order and emptying the cart are ONE transaction:
// all three are saved, or none of them.
export const createOrder = async (req, res) => {
  const { shippingAddress } = req.body ?? {};
  const address = typeof shippingAddress === "string" ? shippingAddress.trim() : "";

  if (!address) {
    return res.status(400).json({ message: "Please provide a shipping address" });
  }

  // MongoDB may retry this function, so it only works with the database (no res.json inside)
  const order = await mongoose.connection.transaction(async (session) => {
    const cart = await Cart.findOne({ user: req.user._id }).session(session);

    if (!cart || cart.items.length === 0) {
      throw httpError(400, "Your cart is empty");
    }

    const products = await Product.find({
      _id: { $in: cart.items.map((item) => item.product) },
    }).session(session);
    const productById = new Map(products.map((p) => [p._id.toString(), p]));

    // Each update only succeeds if enough stock is left at that moment,
    // so two buyers can never take the same last unit
    const orderItems = [];
    for (const item of cart.items) {
      const product = productById.get(item.product.toString());

      // The product may have been deleted after it was added to the cart
      if (!product) {
        throw httpError(
          400,
          "Some items in your cart are no longer available. Please review your cart.",
        );
      }

      const result = await Product.updateOne(
        { _id: product._id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, sold: item.quantity } },
        { session },
      );

      if (result.modifiedCount === 0) {
        throw httpError(
          400,
          `Not enough stock for "${product.name}" (requested: ${item.quantity})`,
        );
      }

      orderItems.push({
        product: product._id,
        quantity: item.quantity,
        priceAtPurchase: product.price,
        nameAtPurchase: product.name,
        imageAtPurchase: product.images?.[0],
      });
    }

    const itemsTotal = orderItems.reduce(
      (sum, item) => sum + item.priceAtPurchase * item.quantity,
      0,
    );
    const deliveryFee = deliveryFeeFor(itemsTotal);

    // Order.create with a session needs an array
    const [createdOrder] = await Order.create(
      [
        {
          user: req.user._id,
          items: orderItems,
          deliveryFee,
          totalPrice: itemsTotal + deliveryFee,
          shippingAddress: address,
        },
      ],
      { session },
    );

    await Cart.updateOne({ _id: cart._id }, { $set: { items: [] } }, { session });

    return createdOrder;
  });

  res.status(201).json(order);
};

// GET /api/orders: my orders, newest first
export const getOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate("items.product");

  res.status(200).json(orders);
};

// GET /api/orders/:id: one of my orders (someone else's order is a 404)
export const getOrderById = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).populate(
    "items.product",
  );

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  res.status(200).json(order);
};

// GET /api/orders/admin/all?status=pending&page=1&limit=20: every order, newest first
export const getAllOrders = async (req, res) => {
  const { status, page, limit } = req.query;
  const filter = ORDER_STATUSES.includes(status) ? { status } : {};

  const currentPage = Math.max(parseInt(page) || 1, 1);
  const pageLimit = Math.min(Math.max(parseInt(limit) || 20, 1), 100);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .populate("user", "username email"),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    orders,
    total,
    currentPage,
    totalPages: Math.ceil(total / pageLimit),
  });
};

// GET /api/orders/admin/stats: everything the admin dashboard shows, in one request
export const getAdminStats = async (req, res) => {
  // All the queries run at the same time
  const [totals, byStatus, recentOrders, lowStock, productsCount, customersCount] =
    await Promise.all([
      // revenue and order count, without cancelled orders
      Order.aggregate([
        { $match: { status: { $ne: "cancelled" } } },
        { $group: { _id: null, revenue: { $sum: "$totalPrice" }, orders: { $sum: 1 } } },
      ]),
      Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Order.find().sort({ createdAt: -1 }).limit(5).populate("user", "username email"),
      Product.find({ stock: { $lt: LOW_STOCK } })
        .sort({ stock: 1 })
        .limit(10)
        .select("name slug images stock"),
      Product.countDocuments(),
      User.countDocuments({ role: "customer" }),
    ]);

  const revenue = totals[0]?.revenue ?? 0;
  const paidOrders = totals[0]?.orders ?? 0;

  // Every status appears, even with 0 orders
  const ordersByStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  byStatus.forEach((s) => (ordersByStatus[s._id] = s.count));

  res.status(200).json({
    revenue,
    averageOrderValue: paidOrders ? revenue / paidOrders : 0,
    ordersByStatus,
    productsCount,
    customersCount,
    recentOrders,
    lowStock,
  });
};

// PUT /api/orders/:id/status  { status }
// A cancelled order can't change any more; cancelling puts the items back in stock.
export const updateOrderStatus = async (req, res) => {
  const { status } = req.body ?? {};

  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid status value" });
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (order.status === status) {
    return res.status(200).json(order);
  }

  if (order.status === "cancelled") {
    return res.status(400).json({ message: "A cancelled order cannot be changed" });
  }

  if (status === "cancelled") {
    // One transaction, and only a pending/shipped order matches: if two admins
    // cancel at the same time, the stock is still put back only once
    const cancelled = await mongoose.connection.transaction(async (session) => {
      const updated = await Order.findOneAndUpdate(
        { _id: order._id, status: { $in: ["pending", "shipped"] } },
        { status: "cancelled" },
        { new: true, session },
      );

      if (!updated) {
        throw httpError(400, "This order can no longer be cancelled");
      }

      await restoreStock(updated.items, session);
      return updated;
    });

    return res.status(200).json(cancelled);
  }

  order.status = status;
  await order.save();

  res.status(200).json(order);
};
