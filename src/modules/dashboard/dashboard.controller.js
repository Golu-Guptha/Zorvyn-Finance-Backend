const dashboardService = require('./dashboard.service');
const catchAsync = require('../../utils/catchAsync');
const ApiResponse = require('../../utils/ApiResponse');

/**
 * Dashboard controller — serves aggregated data for the frontend.
 */

/**
 * @desc    Get financial summary (income, expense, net balance)
 * @route   GET /api/dashboard/summary
 * @access  Analyst, Admin
 */
const getSummary = catchAsync(async (req, res) => {
  const summary = await dashboardService.getSummary();

  new ApiResponse(200, 'Financial summary retrieved', summary).send(res);
});

/**
 * @desc    Get category-wise breakdown
 * @route   GET /api/dashboard/category-breakdown
 * @access  Analyst, Admin
 */
const getCategoryBreakdown = catchAsync(async (req, res) => {
  const breakdown = await dashboardService.getCategoryBreakdown();

  new ApiResponse(200, 'Category breakdown retrieved', breakdown).send(res);
});

/**
 * @desc    Get monthly income/expense trends
 * @route   GET /api/dashboard/trends
 * @access  Analyst, Admin
 */
const getTrends = catchAsync(async (req, res) => {
  const trends = await dashboardService.getMonthlyTrends();

  new ApiResponse(200, 'Monthly trends retrieved', trends).send(res);
});

/**
 * @desc    Get recent financial activity
 * @route   GET /api/dashboard/recent-activity
 * @access  Analyst, Admin
 */
const getRecentActivity = catchAsync(async (req, res) => {
  const limit = req.query.limit || 10;
  const activity = await dashboardService.getRecentActivity(limit);

  new ApiResponse(200, 'Recent activity retrieved', activity).send(res);
});

module.exports = { getSummary, getCategoryBreakdown, getTrends, getRecentActivity };
