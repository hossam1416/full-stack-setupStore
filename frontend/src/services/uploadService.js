import { apiRequest } from "./api";

export const uploadService = {
  image(file) {
    const form = new FormData();
    form.append("image", file);
    return apiRequest("/uploads", { method: "POST", body: form });
  },
};
