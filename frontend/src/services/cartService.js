import { api } from "./api";

// The logged-in user's cart. -> { items: [{ product, quantity }] }
export const cartService = {
  get: () => api.get("/cart"),
  add: (productId, quantity = 1) => api.post("/cart", { productId, quantity }), // adds to the quantity
  setQuantity: (productId, quantity) => api.put("/cart", { productId, quantity }),
  remove: (productId) => api.delete(`/cart/${productId}`),
  clear: () => api.delete("/cart"), // everything at once
};
