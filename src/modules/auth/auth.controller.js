const authService = require('./auth.service');
const catchAsync = require('../../utils/catchAsync');
const ApiResponse = require('../../utils/ApiResponse');

/**
 * Auth controller — thin layer that calls the service
 * and sends responses. No business logic here.
 */

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = catchAsync(async (req, res) => {
  const { name, email, password, role } = req.body;

  const result = await authService.register({ name, email, password, role });

  new ApiResponse(201, 'User registered successfully', result).send(res);
});

/**
 * @desc    Login user and return JWT token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const result = await authService.login({ email, password });

  new ApiResponse(200, 'Login successful', result).send(res);
});

/**
 * @desc    Get current authenticated user's profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = catchAsync(async (req, res) => {
  const user = await authService.getProfile(req.user.id);

  new ApiResponse(200, 'Profile retrieved successfully', user).send(res);
});

module.exports = { register, login, getMe };
