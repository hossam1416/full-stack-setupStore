import { api } from "./api";

export const buildService = {
  options: (slot, components) => api.post("/builder/options", { slot, components }),
  check: (components) => api.post("/builder/check-compatibility", { components }),

  questions: () => api.get("/builder/questions"),
  recommend: (answers) => api.post("/builder/recommend", { answers }),

  list: () => api.get("/builder"),
  save: (name, components) => api.post("/builder", { name, components }),
  remove: (id) => api.delete(`/builder/${id}`),
};
