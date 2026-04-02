const jwt = require('jsonwebtoken');
const config = require('../config');
const prisma = require('../config/database');
const ApiError = require('../utils/ApiError');

/**
 * JWT authentication middleware.
 *
 * Extracts the token from the Authorization header,
 * verifies it, looks up the user, and attaches the
 * user object to `req.user` for downstream handlers.
 *
 * If the token is missing, invalid, or the user is
 * inactive/deleted, access is denied.
 */
const authenticate = async (req, res, next) => {
  try {
    // 1. Extract token from "Bearer <token>" header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Access denied. No token provided');
    }

    const token = authHeader.split(' ')[1];

    // 2. Verify the token
    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.secret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Token has expired. Please login again');
      }
      throw new ApiError(401, 'Invalid token');
    }

    // 3. Check if the user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (!user) {
      throw new ApiError(401, 'User associated with this token no longer exists');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated. Please contact an administrator');
    }

    // 4. Attach user to request for downstream use
    req.user = user;
    next();

  } catch (error) {
    next(error);
  }
};

module.exports = authenticate;
