const rateLimit = require('express-rate-limit');
const config = require('../config');

/**
 * Rate limiter middleware to prevent brute-force attacks.
 * Applied primarily to authentication routes.
 */
const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs, // Typically 15 minutes
  max: config.rateLimit.maxRequests,     // Limit each IP to X requests per windowMs
  standardHeaders: true,               // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false,                // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes',
  },
  skipSuccessfulRequests: true,        // Don't count successful logins against the rate limit
});

module.exports = {
  authLimiter,
};
