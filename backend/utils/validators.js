const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// only strings, so nobody can send { "$ne": null } as an email
export const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

export const isValidEmail = (email) => EMAIL_RE.test(email);

// bcrypt reads only the first 72 bytes
export const getPasswordError = (password) => {
  if (typeof password !== "string") return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters";
  if (password.length > 72) return "Password must be at most 72 characters";
  return null;
};
