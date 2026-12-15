import User from "../models/User.js";
import bcrypt from "bcryptjs";
import { getPasswordError } from "../utils/validators.js";
import { generateToken } from "../utils/authToken.js";

export const updateProfile = async (req, res) => {
  const { username, email } = req.body ?? {};

  if (email !== undefined) {
    return res.status(400).json({ message: "Email cannot be changed" });
  }

  if (typeof username !== "string" || !username.trim()) {
    return res.status(400).json({ message: "Invalid username" });
  }

  const user = req.user;
  user.username = username.trim();

  await user.save();

  res.status(200).json({
    _id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
  });
};

export const updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};

  if (typeof currentPassword !== "string" || !currentPassword) {
    return res.status(400).json({ message: "Current password is required" });
  }

  const passwordError = getPasswordError(newPassword);
  if (passwordError) {
    return res.status(400).json({ message: passwordError });
  }

  // the password is hidden in the model, so we ask for it here
  const user = await User.findById(req.user._id).select("+password");

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    return res.status(400).json({ message: "Current password is incorrect" });
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.passwordChangedAt = new Date(); // logs out the other devices
  await user.save();

  // new token so this device stays logged in
  res.status(200).json({ message: "Password updated successfully", token: generateToken(user) });
};

export const getMe = (req, res) => {
  res.status(200).json(req.user);
};
