import { api, toQuery } from "./api";

export const productService = {
  list: (params) => api.get(`/products${toQuery(params)}`),

  filters: (params) => api.get(`/products/filters${toQuery(params)}`),

  get: (slug) => api.get(`/products/${slug}`),

  create: (data) => api.post("/products", data),
  update: (id, data) => api.put(`/products/${id}`, data),
  remove: (id) => api.delete(`/products/${id}`),
};
