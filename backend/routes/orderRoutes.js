import express from "express";
import {
  createOrder,
  getOrders,
  getOrderById,
  getAllOrders,
  getAdminStats,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

// /api/orders: logged-in users for their own orders, admin for the rest
const router = express.Router();
router.use(protect);

router.post("/", createOrder);
router.get("/", getOrders);
router.get("/admin/all", adminOnly, getAllOrders); // admin routes before "/:id"
router.get("/admin/stats", adminOnly, getAdminStats);
router.put("/:id/status", adminOnly, updateOrderStatus);
router.get("/:id", getOrderById);

export default router;
