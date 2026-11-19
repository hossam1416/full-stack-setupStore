import { api } from "./api";

export const favoriteService = {
  list: () => api.get("/favorites"), // full products
  add: (productId) => api.post(`/favorites/${productId}`), // -> updated list of ids
  remove: (productId) => api.delete(`/favorites/${productId}`), // -> updated list of ids
};
