import { apiRequest } from "./api";

// Admin only: product photos, stored on Cloudinary by the backend.
export const uploadService = {
  // file: a File from an <input type="file">. Resolves to { url }.
  image(file) {
    const form = new FormData();
    form.append("image", file);
    return apiRequest("/uploads", { method: "POST", body: form });
  },
};
