import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

// Returns a positive integer, the fallback when the value is missing, or null when invalid
const parseQuantity = (value, fallback) => {
  if (value === undefined || value === null) return fallback;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : null;
};

// POST /api/cart  { productId, quantity? }: adds to the quantity already in the cart
export const addToCart = async (req, res) => {
  const { productId, quantity } = req.body ?? {};

  if (!productId) {
    return res.status(400).json({ message: "Please provide a product id" });
  }

  const qty = parseQuantity(quantity, 1);
  if (qty === null) {
    return res.status(400).json({ message: "Quantity must be a positive whole number" });
  }

  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  // Atomic get-or-create, so two simultaneous requests can't create two carts
  const cart = await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $setOnInsert: { items: [] } },
    { upsert: true, new: true },
  );

  const existingItem = cart.items.find((item) => item.product.toString() === String(productId));

  const nextQuantity = (existingItem?.quantity ?? 0) + qty;
  if (nextQuantity > product.stock) {
    return res.status(400).json({
      message:
        product.stock === 0
          ? `"${product.name}" is out of stock`
          : `Only ${product.stock} of "${product.name}" in stock`,
    });
  }

  if (existingItem) {
    existingItem.quantity = nextQuantity;
  } else {
    cart.items.push({ product: productId, quantity: qty });
  }

  await cart.save();
  res.status(200).json(cart);
};

// GET /api/cart: with full product details
export const getCart = async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");

  if (!cart) {
    return res.status(200).json({ user: req.user._id, items: [] });
  }

  // Safety net: drop items whose product no longer exists
  const validItems = cart.items.filter((item) => item.product);

  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }

  res.status(200).json(cart);
};

// PUT /api/cart  { productId, quantity }: sets the quantity
export const updateCartItem = async (req, res) => {
  const { productId, quantity } = req.body ?? {};
  const qty = parseQuantity(quantity, null);

  if (!productId || qty === null) {
    return res.status(400).json({
      message: "Please provide a product id and a positive whole quantity",
    });
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    return res.status(404).json({ message: "Cart not found" });
  }

  const item = cart.items.find((item) => item.product.toString() === String(productId));
  if (!item) {
    return res.status(404).json({ message: "Item not found in cart" });
  }

  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  if (qty > product.stock) {
    return res.status(400).json({
      message: `Only ${product.stock} of "${product.name}" in stock`,
    });
  }

  item.quantity = qty;
  await cart.save();

  res.status(200).json(cart);
};

// DELETE /api/cart: empties the cart in one request ("Clear cart")
export const clearCart = async (req, res) => {
  const cart = await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $set: { items: [] } },
    { new: true },
  );

  res.status(200).json(cart ?? { user: req.user._id, items: [] });
};

// DELETE /api/cart/:productId
export const removeFromCart = async (req, res) => {
  const cart = await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { items: { product: req.params.productId } } },
    { new: true },
  );

  if (!cart) {
    return res.status(404).json({ message: "Cart not found" });
  }

  res.status(200).json(cart);
};
