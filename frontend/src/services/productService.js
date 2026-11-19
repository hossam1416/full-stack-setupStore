import { api, toQuery } from "./api";

export const productService = {
  // params: { search, section, category, brand, minPrice, maxPrice, inStock, sort, page, limit,
  //           "specs.<name>", "specs.<name>.min", "specs.<name>.max" }
  // -> { products, total, currentPage, totalPages }
  list: (params) => api.get(`/products${toQuery(params)}`),

  // What the filter sidebar can offer, for one category or a whole section:
  // { category, section, brands: [{ value, count }], price: { min, max }, specs: [...] }
  filters: (params) => api.get(`/products/filters${toQuery(params)}`), // { category } or { section }

  get: (slug) => api.get(`/products/${slug}`),

  // Admin only. data: { name, description, price, category, brand, specs, images, stock }
  // `specs` must follow the category's specifications (the error message names the problem).
  create: (data) => api.post("/products", data),
  update: (id, data) => api.put(`/products/${id}`, data),
  remove: (id) => api.delete(`/products/${id}`), // also removes it from carts, favorites, builds
};
