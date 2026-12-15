import { api } from "./api";

export const cartService = {
  get: () => api.get("/cart"),
  add: (productId, quantity = 1) => api.post("/cart", { productId, quantity }),
  setQuantity: (productId, quantity) => api.put("/cart", { productId, quantity }),
  remove: (productId) => api.delete(`/cart/${productId}`),
  clear: () => api.delete("/cart"),
};
