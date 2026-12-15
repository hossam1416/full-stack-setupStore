import { api } from "./api";

export const compareService = {
  get: (ids) => api.get(`/compare?ids=${ids.join(",")}`),
};
