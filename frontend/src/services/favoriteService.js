import { api } from "./api";

export const favoriteService = {
  list: () => api.get("/favorites"),
  add: (productId) => api.post(`/favorites/${productId}`),
  remove: (productId) => api.delete(`/favorites/${productId}`),
};
