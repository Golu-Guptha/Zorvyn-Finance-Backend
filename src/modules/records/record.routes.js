const express = require('express');
const recordController = require('./record.controller');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const recordValidation = require('./record.validation');

const router = express.Router();

/**
 * Financial record routes.
 *
 * Read endpoints are open to all authenticated users (VIEWER, ANALYST, ADMIN).
 * Write endpoints (create, update, delete) are restricted to ADMIN only.
 *
 * GET    /api/records          — List records (filtered, paginated)
 * GET    /api/records/:id      — Get a single record
 * POST   /api/records          — Create a record (admin only)
 * PATCH  /api/records/:id      — Update a record (admin only)
 * DELETE /api/records/:id      — Soft delete a record (admin only)
 */

// All routes require authentication
router.use(authenticate);

// ─── Read Routes (all authenticated roles) ───────────────
router.get(
  '/',
  validate(recordValidation.getRecords),
  recordController.getRecords
);

router.get(
  '/:id',
  validate(recordValidation.getRecord),
  recordController.getRecord
);

// ─── Write Routes (admin only) ──────────────────────────
router.post(
  '/',
  authorize('ADMIN'),
  validate(recordValidation.createRecord),
  recordController.createRecord
);

router.patch(
  '/:id',
  authorize('ADMIN'),
  validate(recordValidation.updateRecord),
  recordController.updateRecord
);

router.delete(
  '/:id',
  authorize('ADMIN'),
  validate(recordValidation.deleteRecord),
  recordController.deleteRecord
);

module.exports = router;
