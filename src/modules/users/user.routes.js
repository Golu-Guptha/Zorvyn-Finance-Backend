const express = require('express');
const userController = require('./user.controller');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const userValidation = require('./user.validation');

const router = express.Router();

/**
 * User management routes — all require ADMIN role.
 *
 * GET    /api/users          — List all users (paginated)
 * GET    /api/users/:id      — Get a single user
 * PATCH  /api/users/:id      — Update user details
 * DELETE /api/users/:id      — Soft delete (deactivate) a user
 */

// All routes in this file require authentication + admin role
router.use(authenticate, authorize('ADMIN'));

router.get(
  '/',
  validate(userValidation.getUsers),
  userController.getUsers
);

router.get(
  '/:id',
  validate(userValidation.getUser),
  userController.getUser
);

router.patch(
  '/:id',
  validate(userValidation.updateUser),
  userController.updateUser
);

router.delete(
  '/:id',
  validate(userValidation.deleteUser),
  userController.deleteUser
);

module.exports = router;
