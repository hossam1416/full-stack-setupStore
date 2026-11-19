// At most `max` requests per IP in each `windowMs`: stops password guessing on login
// and email flooding on forgot-password. Counters live in memory (reset on restart).
export const rateLimit = ({ windowMs, max, message }) => {
  const hits = new Map(); // ip -> { count, resetAt }

  // Forget expired entries once per window, so the map does not grow forever
  setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(ip);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    const entry = hits.get(req.ip);

    if (!entry || entry.resetAt <= now) {
      hits.set(req.ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;

    if (entry.count > max) {
      res.set("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ message });
    }

    next();
  };
};

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

export const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  max: 10,
  message: "Too many login attempts. Please try again in 15 minutes.",
});

export const registerLimiter = rateLimit({
  windowMs: ONE_HOUR,
  max: 10,
  message: "Too many accounts created. Please try again later.",
});

export const passwordResetLimiter = rateLimit({
  windowMs: ONE_HOUR,
  max: 5,
  message: "Too many password reset requests. Please try again in an hour.",
});
