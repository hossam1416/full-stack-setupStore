import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import { httpError } from "../utils/httpError.js";

// POST /api/uploads (admin, multipart form with an "image" field)
// Stores the image on Cloudinary and answers { url }. The product form then saves
// that URL in product.images, like any other image link.
export const uploadProductImage = async (req, res) => {
  if (!isCloudinaryConfigured()) {
    throw httpError(500, "Image upload is not set up: add the CLOUDINARY_* keys to .env");
  }
  if (!req.file) {
    throw httpError(400, 'Send the image in a form field named "image"');
  }

  const result = await sendToCloudinary(req.file.buffer);

  // f_auto,q_auto: Cloudinary serves each visitor the lightest format (WebP, AVIF...)
  // and a good-enough quality, which keeps the free plan's bandwidth low
  const url = result.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");

  res.status(201).json({ url });
};

// Cloudinary's upload_stream works with a callback; this wraps it in a promise.
// Images bigger than 1200 px are shrunk once, when stored.
function sendToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "setupstore/products",
        resource_type: "image",
        transformation: [{ width: 1200, height: 1200, crop: "limit" }],
      },
      (error, result) => (error ? reject(httpError(502, error.message)) : resolve(result)),
    );
    stream.end(buffer);
  });
}
