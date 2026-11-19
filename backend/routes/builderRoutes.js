import express from "express";
import {
  getQuestions,
  recommendBuild,
  checkCompatibility,
  getSlotOptions,
  createBuild,
  getBuilds,
  deleteBuild,
} from "../controllers/builderController.js";
import { protect } from "../middleware/authMiddleware.js";

// /api/builder: logged-in users
const router = express.Router();
router.use(protect);

router.get("/questions", getQuestions);
router.post("/recommend", recommendBuild);
router.post("/check-compatibility", checkCompatibility);
router.post("/options", getSlotOptions);

// saved builds
router.get("/", getBuilds);
router.post("/", createBuild);
router.delete("/:id", deleteBuild);

export default router;
