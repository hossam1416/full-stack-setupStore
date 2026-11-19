const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns a trimmed, lowercased email, or "" when the input is not a string.
// Rejecting non-strings also blocks NoSQL operator injection like { "$ne": null }.
export const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

export const isValidEmail = (email) => EMAIL_RE.test(email);

// Returns an error message, or null when the password is acceptable.
// bcrypt ignores everything after 72 bytes, hence the upper limit.
export const getPasswordError = (password) => {
  if (typeof password !== "string") return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters";
  if (password.length > 72) return "Password must be at most 72 characters";
  return null;
};
