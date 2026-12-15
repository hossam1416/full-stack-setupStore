import express from "express";
import { uploadProductImage } from "../controllers/uploadController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { uploadImage } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/", protect, adminOnly, uploadImage, uploadProductImage);

export default router;
