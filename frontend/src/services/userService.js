import { api } from "./api";

// The logged-in user's own account.
export const userService = {
  // Returns the updated user: { _id, username, email, role }. A taken email -> 409.
  updateProfile: ({ username }) => api.put("/users/profile", { username }), // the email can't change
  // Wrong current password -> 400 "Current password is incorrect".
  updatePassword: (currentPassword, newPassword) =>
    api.put("/users/password", { currentPassword, newPassword }),
};
