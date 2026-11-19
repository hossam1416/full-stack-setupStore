import express from "express";
import {
  getProducts,
  getProductFilters,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

// /api/products: reading is public, changes are admin only
const router = express.Router();

router.get("/", getProducts);
router.get("/filters", getProductFilters); // before "/:slug", or "filters" is read as a slug
router.get("/:slug", getProductBySlug);
router.post("/", protect, adminOnly, createProduct);
router.put("/:id", protect, adminOnly, updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

export default router;
