const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const LOCAL_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

/**
 * Builds the CORS middleware allowing configured origins and local dev servers.
 */
function createCorsMiddleware() {
  const configuredOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, Node test runner) with no Origin header
      if (!origin) {
        return callback(null, true);
      }

      if (configuredOrigins.includes(origin)) {
        return callback(null, true);
      }

      if (process.env.NODE_ENV !== 'production' && LOCAL_ORIGIN_REGEX.test(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    optionsSuccessStatus: 204
  });
}

/**
 * General rate limiter for all /api routes.
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number.parseInt(process.env.API_RATE_LIMIT_MAX, 10) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        message: 'Too many requests. Please try again later.'
      }
    });
  }
});

/**
 * Stricter rate limiter specifically for internship application submissions.
 */
const applicationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number.parseInt(process.env.APPLICATION_RATE_LIMIT_MAX, 10) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: {
        message: 'Too many application submissions. Please try again later.'
      }
    });
  }
});

module.exports = {
  helmetMiddleware: helmet(),
  corsMiddleware: createCorsMiddleware(),
  apiLimiter,
  applicationLimiter
};
