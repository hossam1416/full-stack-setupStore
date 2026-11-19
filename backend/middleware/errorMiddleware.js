import { MAX_IMAGE_MB } from "./uploadMiddleware.js";

// No route matched
export const notFound = (req, res) => {
  res
    .status(404)
    .json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Every error ends here and is answered as { message }.
// Express 5 sends errors thrown in async controllers here by itself.
export const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || err.status || 500;
  let message = err.message || "Server error";

  // Turn common library errors into clear messages
  if (err.name === "CastError") {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || "value";
    message = `${field} already exists`;
  } else if (err.name === "MulterError") {
    status = 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? `The image is too big (${MAX_IMAGE_MB} MB at most)`
        : err.message;
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON body";
  }

  // Unexpected errors: log them, and don't show internal details in production
  if (status >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === "production") message = "Server error";
  }

  res.status(status).json({ message });
};
