// Error with an HTTP status. The error middleware reads err.statusCode,
// so a controller can simply `throw httpError(400, "...")`.
// Inside a transaction, throwing also rolls everything back automatically.
export const httpError = (statusCode, message) =>
  Object.assign(new Error(message), { statusCode });
