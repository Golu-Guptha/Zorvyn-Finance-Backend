const userService = require('./user.service');
const catchAsync = require('../../utils/catchAsync');
const ApiResponse = require('../../utils/ApiResponse');

/**
 * User controller — thin layer, delegates to service.
 */

/**
 * @desc    Get all users (paginated, filterable)
 * @route   GET /api/users
 * @access  Admin
 */
const getUsers = catchAsync(async (req, res) => {
  const result = await userService.getUsers(req.query);

  new ApiResponse(200, 'Users retrieved successfully', result).send(res);
});

/**
 * @desc    Get a single user by ID
 * @route   GET /api/users/:id
 * @access  Admin
 */
const getUser = catchAsync(async (req, res) => {
  const user = await userService.getUserById(req.params.id);

  new ApiResponse(200, 'User retrieved successfully', user).send(res);
});

/**
 * @desc    Update a user (role, name, status)
 * @route   PATCH /api/users/:id
 * @access  Admin
 */
const updateUser = catchAsync(async (req, res) => {
  const user = await userService.updateUser(
    req.params.id,
    req.body,
    req.user.id  // Pass the requesting user's ID for self-protection checks
  );

  new ApiResponse(200, 'User updated successfully', user).send(res);
});

/**
 * @desc    Soft delete (deactivate) a user
 * @route   DELETE /api/users/:id
 * @access  Admin
 */
const deleteUser = catchAsync(async (req, res) => {
  const result = await userService.deleteUser(req.params.id, req.user.id);

  new ApiResponse(200, result.message).send(res);
});

module.exports = { getUsers, getUser, updateUser, deleteUser };
