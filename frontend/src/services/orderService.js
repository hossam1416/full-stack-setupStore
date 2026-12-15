import { api, toQuery } from "./api";

export const orderService = {
  list: () => api.get("/orders"),
  get: (id) => api.get(`/orders/${id}`),
  create: (shippingAddress) => api.post("/orders", { shippingAddress }),

  adminList: (params) => api.get(`/orders/admin/all${toQuery(params)}`),
  adminStats: () => api.get("/orders/admin/stats"),
  setStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
};
