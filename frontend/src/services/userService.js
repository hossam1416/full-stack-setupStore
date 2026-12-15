import { api, tokenStorage } from "./api";

export const userService = {
  updateProfile: ({ username }) => api.put("/users/profile", { username }),
  // the old token stops working, so we save the new one
  async updatePassword(currentPassword, newPassword) {
    const result = await api.put("/users/password", { currentPassword, newPassword });
    tokenStorage.set(result.token);
    return result;
  },
};
