import { api, tokenStorage } from "./api";

// The logged-in user's own account.
export const userService = {
  // Returns the updated user: { _id, username, email, role }. A taken username -> 409.
  updateProfile: ({ username }) => api.put("/users/profile", { username }), // the email can't change
  // Wrong current password -> 400 "Current password is incorrect".
  // The change logs out every other device; this one gets a new token, saved here.
  async updatePassword(currentPassword, newPassword) {
    const result = await api.put("/users/password", { currentPassword, newPassword });
    tokenStorage.set(result.token);
    return result;
  },
};
