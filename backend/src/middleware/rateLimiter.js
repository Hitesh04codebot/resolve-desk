// Rate limiter for authentication endpoints to defend against brute-force attacks.
// Applied to /auth/login and /auth/register in auth.routes.js.
const rateLimit = require('express-rate-limit');

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, res) {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many attempts, try again later',
        details: []
      }
    });
  }
});

module.exports = { authRateLimiter };
