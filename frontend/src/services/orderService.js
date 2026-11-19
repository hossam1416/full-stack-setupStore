import { api, toQuery } from "./api";

// status: "pending" | "shipped" | "delivered" | "cancelled"
export const orderService = {
  // The logged-in user's orders, newest first.
  list: () => api.get("/orders"),
  get: (id) => api.get(`/orders/${id}`),
  create: (shippingAddress) => api.post("/orders", { shippingAddress }), // turns the cart into an order

  // Admin only
  adminList: (params) => api.get(`/orders/admin/all${toQuery(params)}`), // { status, page, limit } -> { orders, total, currentPage, totalPages }
  adminStats: () => api.get("/orders/admin/stats"),
  setStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
};
