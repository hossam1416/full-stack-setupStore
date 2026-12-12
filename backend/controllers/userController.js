import User from "../models/User.js";
import bcrypt from "bcryptjs";
import { getPasswordError } from "../utils/validators.js";
import { generateToken } from "../utils/authToken.js";

// PUT /api/users/profile  { username }
// The email is the account's identity (login, password reset), so it cannot be changed
export const updateProfile = async (req, res) => {
  const { username, email } = req.body ?? {};

  if (email !== undefined) {
    return res.status(400).json({ message: "Email cannot be changed" });
  }

  if (typeof username !== "string" || !username.trim()) {
    return res.status(400).json({ message: "Invalid username" });
  }

  // req.user is the full user, loaded by the protect middleware
  const user = req.user;
  user.username = username.trim();

  // A duplicate username throws code 11000, which the error middleware turns into 409
  await user.save();

  res.status(200).json({
    _id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
  });
};

// PUT /api/users/password  { currentPassword, newPassword }
export const updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};

  if (typeof currentPassword !== "string" || !currentPassword) {
    return res.status(400).json({ message: "Current password is required" });
  }

  const passwordError = getPasswordError(newPassword);
  if (passwordError) {
    return res.status(400).json({ message: passwordError });
  }

  // the password isn't in req.user (select: false), so load it here
  const user = await User.findById(req.user._id).select("+password");

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    return res.status(400).json({ message: "Current password is incorrect" });
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.passwordChangedAt = new Date(); // every other device is logged out
  await user.save();

  // ...but not this one: it gets a new token, made after the change
  res.status(200).json({ message: "Password updated successfully", token: generateToken(user) });
};

// GET /api/users/me: who the saved token belongs to (the frontend calls it on page load)
export const getMe = (req, res) => {
  res.status(200).json(req.user);
};
