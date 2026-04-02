const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../../config/database');
const config = require('../../config');
const ApiError = require('../../utils/ApiError');

/**
 * Authentication service — handles all auth business logic.
 *
 * Controllers call these methods and don't deal with
 * password hashing, token generation, or database queries directly.
 */

/**
 * Generate a JWT token for a given user ID.
 */
const generateToken = (userId) => {
  return jwt.sign({ userId }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
};

/**
 * Register a new user.
 *
 * Hashes the password, creates the user in the database,
 * and returns the user data along with a JWT token.
 */
const register = async ({ name, email, password, role }) => {
  // Check if email is already taken
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  // Hash password before storing
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Create user
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: role || 'VIEWER',
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  // Generate access token
  const token = generateToken(user.id);

  return { user, token };
};

/**
 * Authenticate a user with email and password.
 *
 * Validates credentials, checks account status, and
 * returns a JWT token if everything checks out.
 */
const login = async ({ email, password }) => {
  // Find user by email (include password for comparison)
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // Check if the account is active
  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Please contact an administrator');
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // Generate token
  const token = generateToken(user.id);

  // Return user data without the password
  const { password: _, ...userWithoutPassword } = user;

  return { user: userWithoutPassword, token };
};

/**
 * Get the full profile of the currently authenticated user.
 */
const getProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return user;
};

module.exports = { register, login, getProfile };
