import jwt from "jsonwebtoken";

export const generateToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

// tokens made before the password change are refused
// JWT time is in seconds, so we divide by 1000
export const isTokenOutdated = (issuedAt, passwordChangedAt) =>
  Boolean(passwordChangedAt) && issuedAt < Math.floor(passwordChangedAt.getTime() / 1000);
