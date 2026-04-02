/**
 * Wraps an async route handler so that any rejected promise
 * is automatically forwarded to Express's error handler.
 *
 * Without this, every controller would need its own try/catch block.
 *
 * Usage:
 *   router.get('/users', catchAsync(async (req, res) => { ... }));
 */
const catchAsync = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = catchAsync;
