/**
 * Custom API error class for consistent error handling.
 *
 * Extends the native Error class with an HTTP status code and
 * an operational flag to distinguish expected errors (bad input,
 * not found) from unexpected crashes.
 */
class ApiError extends Error {
  constructor(statusCode, message, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';

    // Capture stack trace, excluding the constructor call from it
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
