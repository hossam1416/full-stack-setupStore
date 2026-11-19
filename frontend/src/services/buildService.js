import { api } from "./api";

// The PC builder. components = { cpu: id, motherboard: id, ... } (any slot may be missing)
export const buildService = {
  // Every product of one slot, cheapest first, each with `compatible` and `issues`
  options: (slot, components) => api.post("/builder/options", { slot, components }),
  // { overallCompatible, estimatedPower, recommendedWattage, checks: [{ pair, compatible, reason }] }
  check: (components) => api.post("/builder/check-compatibility", { components }),

  // The recommendation wizard: the questions, then up to 3 builds for the answers
  questions: () => api.get("/builder/questions"),
  recommend: (answers) => api.post("/builder/recommend", { answers }),

  // Saved builds
  list: () => api.get("/builder"),
  save: (name, components) => api.post("/builder", { name, components }),
  remove: (id) => api.delete(`/builder/${id}`),
};
