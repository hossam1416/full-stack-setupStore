import { api } from "./api";

// Up to 4 products, in the order given, each with its category (and its specifications).
export const compareService = {
  get: (ids) => api.get(`/compare?ids=${ids.join(",")}`),
};
