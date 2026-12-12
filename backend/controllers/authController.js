import User from "../models/User.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { sendEmail } from "../utils/sendEmail.js";
import { generateToken } from "../utils/authToken.js";
import { normalizeEmail, isValidEmail, getPasswordError } from "../utils/validators.js";

// What register and login answer: the user (with their favorites' ids, like GET /users/me)
// + their token
const authResponse = (user) => ({
  _id: user._id,
  username: user.username,
  email: user.email,
  role: user.role,
  favorites: user.favorites,
  token: generateToken(user),
});

// The email gets the raw reset token, the database keeps only its hash
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// POST /api/auth/register  { username, email, password }
export const register = async (req, res) => {
  const { username, email, password } = req.body ?? {};
  const cleanEmail = normalizeEmail(email);

  if (
    typeof username !== "string" ||
    !username.trim() ||
    !cleanEmail ||
    typeof password !== "string"
  ) {
    return res.status(400).json({ message: "All fields are required" });
  }

  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ message: "Please provide a valid email" });
  }

  const passwordError = getPasswordError(password);
  if (passwordError) {
    return res.status(400).json({ message: passwordError });
  }

  const existingUser = await User.findOne({ email: cleanEmail });
  if (existingUser) {
    return res.status(409).json({ message: "User already exists" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    username: username.trim(),
    email: cleanEmail,
    password: hashedPassword,
  });

  res.status(201).json(authResponse(user));
};

// POST /api/auth/login  { email, password }
export const login = async (req, res) => {
  const { email, password } = req.body ?? {};
  const cleanEmail = normalizeEmail(email);

  if (!cleanEmail || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: cleanEmail }).select("+password");
  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  res.status(200).json(authResponse(user));
};

// POST /api/auth/forgot-password  { email }: emails a reset link valid for 15 minutes
export const forgotPassword = async (req, res) => {
  const cleanEmail = normalizeEmail(req.body?.email);

  if (!cleanEmail) {
    return res.status(400).json({ message: "Email is required" });
  }

  const genericResponse = {
    message: "If the email exists, a reset link has been sent",
  };

  const user = await User.findOne({ email: cleanEmail });
  if (!user) {
    return res.status(200).json(genericResponse);
  }

  const resetToken = crypto.randomBytes(32).toString("hex");

  user.resetPasswordToken = hashToken(resetToken);
  user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;
  await user.save();

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "Reset your password",
      html: `
        <p>You requested a password reset.</p>
        <p>Click the link below to reset your password:</p>
        <a href="${resetUrl}">${resetUrl}</a>
        <p>This link expires in 15 minutes.</p>
      `,
    });
  } catch (err) {
    // Same response either way, so the endpoint never reveals which emails exist
    console.error("Failed to send reset email:", err);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
  }

  res.status(200).json(genericResponse);
};

// POST /api/auth/reset-password/:token  { password }
export const resetPassword = async (req, res) => {
  const { token } = req.params;
  const { password } = req.body ?? {};

  const passwordError = getPasswordError(password);
  if (passwordError) {
    return res.status(400).json({ message: passwordError });
  }

  const user = await User.findOne({
    resetPasswordToken: hashToken(token),
    resetPasswordExpires: { $gt: Date.now() },
  }).select("+resetPasswordToken +resetPasswordExpires");

  if (!user) {
    return res.status(400).json({ message: "Invalid or expired reset token" });
  }

  user.password = await bcrypt.hash(password, 10);
  user.passwordChangedAt = new Date(); // logs out every device still using an old token
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.status(200).json({ message: "Password reset successfully" });
};
