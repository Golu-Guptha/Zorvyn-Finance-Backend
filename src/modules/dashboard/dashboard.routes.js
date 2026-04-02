const express = require('express');
const dashboardController = require('./dashboard.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

const router = express.Router();

/**
 * Dashboard routes — analytics endpoints for the finance dashboard.
 *
 * All routes require authentication and at least ANALYST role.
 * Viewers cannot access dashboard analytics.
 *
 * GET /api/dashboard/summary            — Income, expense, net balance
 * GET /api/dashboard/category-breakdown — Totals grouped by category
 * GET /api/dashboard/trends             — Monthly income/expense trends
 * GET /api/dashboard/recent-activity    — Last N transactions
 */

// All dashboard routes require authentication + analyst or admin role
router.use(authenticate, authorize('ANALYST', 'ADMIN'));

router.get('/summary', dashboardController.getSummary);
router.get('/category-breakdown', dashboardController.getCategoryBreakdown);
router.get('/trends', dashboardController.getTrends);
router.get('/recent-activity', dashboardController.getRecentActivity);

module.exports = router;
