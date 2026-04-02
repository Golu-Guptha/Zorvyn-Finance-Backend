const express = require('express');
const authController = require('./auth.controller');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { authLimiter } = require('../../middleware/rateLimiter');
const authValidation = require('./auth.validation');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

/**
 * Auth routes
 *
 * POST   /api/auth/register  — Create a new account
 * POST   /api/auth/login     — Login and get a JWT token
 * GET    /api/auth/me        — Get current user profile (protected)
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     security: []
 */
router.post(
  '/register',
  authLimiter,
  validate(authValidation.register),
  authController.register
);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 *     security: []
 */
router.post(
  '/login',
  authLimiter,
  validate(authValidation.login),
  authController.login
);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current authenticated user profile
 *     tags: [Auth]
 */
router.get(
  '/me',
  authenticate,
  authController.getMe
);

module.exports = router;
