import { api, toQuery } from "./api";

// Each category comes with its `section` ({ name, slug }).
export const categoryService = {
  list: (params) => api.get(`/categories${toQuery(params)}`), // params: { section, builderSlot }

  // Admin only. data: { name, description, section, builderSlot, specifications }
  // A spec change that would break existing products is refused (the message names them).
  create: (data) => api.post("/categories", data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  remove: (id) => api.delete(`/categories/${id}`), // refused while products use it
};
