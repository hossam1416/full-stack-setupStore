import Product from "../models/Product.js";

const MAX_COMPARE = 4;

export const compareProducts = async (req, res) => {
  const { ids } = req.query;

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

  const products = await Product.find({ _id: { $in: idsArray } }).populate("category");

  // $in doesn't keep the order of the ids
  const productById = new Map(products.map((p) => [p._id.toString(), p]));
  const ordered = idsArray.map((id) => productById.get(id)).filter(Boolean);

  res.status(200).json(ordered);
};
