import express from "express";
import { compareProducts } from "../controllers/compareController.js";
import { protect } from "../middleware/authMiddleware.js";

// /api/compare: logged-in users
const router = express.Router();
router.use(protect);

router.get("/", compareProducts);

export default router;
