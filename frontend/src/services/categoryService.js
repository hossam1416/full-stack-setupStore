import { api, toQuery } from "./api";

export const categoryService = {
  list: (params) => api.get(`/categories${toQuery(params)}`),

  create: (data) => api.post("/categories", data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  remove: (id) => api.delete(`/categories/${id}`),
};
