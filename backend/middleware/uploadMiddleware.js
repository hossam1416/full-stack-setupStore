import multer from "multer";
import { httpError } from "../utils/httpError.js";

export const MAX_IMAGE_MB = 5;

// Reads one uploaded image (form field "image") into memory as req.file.
// It is never written to disk: the controller sends it straight to Cloudinary.
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    if (file.mimetype.startsWith("image/")) done(null, true);
    else done(httpError(400, "Only image files can be uploaded"));
  },
}).single("image");
