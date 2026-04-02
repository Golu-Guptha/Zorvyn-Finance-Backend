const ApiError = require('../utils/ApiError');

/**
 * Role-based authorization middleware factory.
 *
 * Takes a list of allowed roles and returns a middleware
 * that checks whether the authenticated user has one of
 * those roles. Must be used AFTER the authenticate middleware.
 *
 * Usage:
 *   router.get('/users', authenticate, authorize('ADMIN'), controller.list);
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action')
      );
    }

    next();
  };
};

module.exports = authorize;
