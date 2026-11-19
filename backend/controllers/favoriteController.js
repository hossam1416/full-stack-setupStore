import User from "../models/User.js";
import Product from "../models/Product.js";

// GET /api/favorites: the user's favorite products, full details
export const getFavorites = async (req, res) => {
  const user = await req.user.populate({
    path: "favorites",
    populate: { path: "category", select: "name slug builderSlot" },
  });

  // Safety net: drop products that no longer exist
  const products = user.favorites.filter(Boolean);

  if (products.length !== user.favorites.length) {
    user.favorites = products.map((p) => p._id);
    await user.save();
  }

  res.status(200).json(products);
};

// POST /api/favorites/:productId
export const addFavorite = async (req, res) => {
  const product = await Product.exists({ _id: req.params.productId });

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  // $addToSet never adds the same id twice, even with two fast clicks
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $addToSet: { favorites: req.params.productId } },
    { new: true },
  );

  res.status(200).json(user.favorites);
};

// DELETE /api/favorites/:productId
export const removeFavorite = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $pull: { favorites: req.params.productId } },
    { new: true },
  );

  res.status(200).json(user.favorites);
};
