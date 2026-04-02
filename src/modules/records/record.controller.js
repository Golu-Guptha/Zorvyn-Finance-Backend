const recordService = require('./record.service');
const catchAsync = require('../../utils/catchAsync');
const ApiResponse = require('../../utils/ApiResponse');

/**
 * Financial record controller — delegates to service layer.
 */

/**
 * @desc    Create a new financial record
 * @route   POST /api/records
 * @access  Admin
 */
const createRecord = catchAsync(async (req, res) => {
  const record = await recordService.createRecord(req.body, req.user.id);

  new ApiResponse(201, 'Financial record created successfully', record).send(res);
});

/**
 * @desc    Get all financial records (filtered, paginated)
 * @route   GET /api/records
 * @access  Viewer, Analyst, Admin
 */
const getRecords = catchAsync(async (req, res) => {
  const result = await recordService.getRecords(req.query);

  new ApiResponse(200, 'Records retrieved successfully', result).send(res);
});

/**
 * @desc    Get a single financial record by ID
 * @route   GET /api/records/:id
 * @access  Viewer, Analyst, Admin
 */
const getRecord = catchAsync(async (req, res) => {
  const record = await recordService.getRecordById(req.params.id);

  new ApiResponse(200, 'Record retrieved successfully', record).send(res);
});

/**
 * @desc    Update a financial record
 * @route   PATCH /api/records/:id
 * @access  Admin
 */
const updateRecord = catchAsync(async (req, res) => {
  const record = await recordService.updateRecord(req.params.id, req.body);

  new ApiResponse(200, 'Record updated successfully', record).send(res);
});

/**
 * @desc    Soft delete a financial record
 * @route   DELETE /api/records/:id
 * @access  Admin
 */
const deleteRecord = catchAsync(async (req, res) => {
  const result = await recordService.deleteRecord(req.params.id);

  new ApiResponse(200, result.message).send(res);
});

module.exports = { createRecord, getRecords, getRecord, updateRecord, deleteRecord };
