import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Logged-in users only: reads "Authorization: Bearer <token>" and puts the user in req.user
export const protect = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  const token = header.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Not authorized, invalid token" });
  }

  // Outside the try: a database failure is a 500, not an invalid token
  const user = await User.findById(decoded.id);

  if (!user) {
    return res.status(401).json({ message: "Not authorized, user not found" });
  }

  req.user = user;

  next();
};

// Admins only. Always used after protect, so req.user is set
export const adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Not authorized as admin" });
  }
  next();
};
