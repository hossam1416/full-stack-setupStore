import express from "express";
import {
  getSections,
  createSection,
  updateSection,
  deleteSection,
} from "../controllers/sectionController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

// /api/sections: reading is public, changes are admin only
const router = express.Router();

router.get("/", getSections);
router.post("/", protect, adminOnly, createSection);
router.put("/:id", protect, adminOnly, updateSection);
router.delete("/:id", protect, adminOnly, deleteSection);

export default router;
