import jwt from "jsonwebtoken";

// The login token (JWT): who the user is, valid for 7 days. After that, log in again.
export const generateToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

// A token made before the password was last changed is refused: changing the password
// logs out every other device (someone who stole a token loses it too).
// JWT times (iat) are in whole seconds, so the change time is compared in seconds as well:
// the new token given right after the change (same second) stays valid.
export const isTokenOutdated = (issuedAt, passwordChangedAt) =>
  Boolean(passwordChangedAt) && issuedAt < Math.floor(passwordChangedAt.getTime() / 1000);
