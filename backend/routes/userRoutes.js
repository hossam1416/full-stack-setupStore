import express from "express";
import { getMe, updateProfile, updatePassword } from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect);

router.get("/me", getMe);
router.put("/profile", updateProfile);
router.put("/password", updatePassword);

export default router;
