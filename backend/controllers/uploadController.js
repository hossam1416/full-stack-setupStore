import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import { httpError } from "../utils/httpError.js";

export const uploadProductImage = async (req, res) => {
  if (!isCloudinaryConfigured()) {
    throw httpError(500, "Image upload is not set up: add the CLOUDINARY_* keys to .env");
  }
  if (!req.file) {
    throw httpError(400, 'Send the image in a form field named "image"');
  }

  const result = await sendToCloudinary(req.file.buffer);

  // cloudinary picks the best format and quality for each browser
  const url = result.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");

  res.status(201).json({ url });
};

// upload_stream uses a callback, so we wrap it in a promise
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
