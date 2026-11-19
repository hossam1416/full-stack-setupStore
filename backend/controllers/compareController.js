import Product from "../models/Product.js";

const MAX_COMPARE = 4;

// GET /api/compare?ids=a,b,c: up to 4 products, in the order asked for
export const compareProducts = async (req, res) => {
  const { ids } = req.query;

  // "a, b,,a" -> ["a", "b"]
  const idsArray =
    typeof ids === "string"
      ? [...new Set(ids.split(",").map((id) => id.trim()).filter(Boolean))]
      : [];

  if (idsArray.length === 0) {
    return res.status(400).json({ message: "Please provide product ids to compare" });
  }
  if (idsArray.length > MAX_COMPARE) {
    return res.status(400).json({ message: `You can compare up to ${MAX_COMPARE} products` });
  }

  // An invalid id becomes a 400 in the error middleware
  const products = await Product.find({ _id: { $in: idsArray } }).populate("category");

  // $in does not keep the order, so return the products in the order requested
  const productById = new Map(products.map((p) => [p._id.toString(), p]));
  const ordered = idsArray.map((id) => productById.get(id)).filter(Boolean);

  res.status(200).json(ordered);
};
