import User from "../models/User.js";
import Product from "../models/Product.js";

export const getFavorites = async (req, res) => {
  const user = await req.user.populate({
    path: "favorites",
    populate: { path: "category", select: "name slug builderSlot" },
  });

  // remove products that were deleted from the store
  const products = user.favorites.filter(Boolean);

  if (products.length !== user.favorites.length) {
    user.favorites = products.map((p) => p._id);
    await user.save();
  }

  res.status(200).json(products);
};

export const addFavorite = async (req, res) => {
  const product = await Product.exists({ _id: req.params.productId });

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  // $addToSet doesn't add the same product twice
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $addToSet: { favorites: req.params.productId } },
    { new: true },
  );

  res.status(200).json(user.favorites);
};

export const removeFavorite = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $pull: { favorites: req.params.productId } },
    { new: true },
  );

  res.status(200).json(user.favorites);
};
