const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');
const config = require('../config');

/**
 * Global error handling middleware.
 *
 * Catches all errors thrown inside route handlers and sends
 * a consistent JSON response. In development, the stack trace
 * is included for easier debugging.
 */
const errorHandler = (err, req, res, next) => {
  // Default to 500 if no status code was set
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Handle Prisma known request errors (e.g., unique constraint violations)
  if (err.code === 'P2002') {
    statusCode = 409;
    const field = err.meta?.target?.[0] || 'field';
    message = `A record with this ${field} already exists`;
  }

  // Handle Prisma record not found
  if (err.code === 'P2025') {
    statusCode = 404;
    message = 'The requested record was not found';
  }

  // Handle JSON parse errors
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON in request body';
  }

  // Log the error
  if (statusCode >= 500) {
    logger.error(`${statusCode} - ${message}`, {
      path: req.originalUrl,
      method: req.method,
      stack: err.stack,
    });
  } else {
    logger.warn(`${statusCode} - ${message}`, {
      path: req.originalUrl,
      method: req.method,
    });
  }

  // Send response
  const response = {
    success: false,
    message,
    ...(config.env === 'development' && { stack: err.stack }),
  };

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
