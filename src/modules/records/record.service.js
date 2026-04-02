const prisma = require('../../config/database');
const ApiError = require('../../utils/ApiError');

/**
 * Financial records service — all business logic for
 * creating, reading, updating, and deleting financial entries.
 */

/**
 * Create a new financial record.
 * Only admins can create records (enforced at route level).
 */
const createRecord = async (data, userId) => {
  const record = await prisma.financialRecord.create({
    data: {
      amount: data.amount,
      type: data.type,
      category: data.category,
      date: new Date(data.date),
      description: data.description || null,
      createdById: userId,
    },
    include: {
      createdBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return record;
};

/**
 * Get a paginated list of financial records with filters.
 *
 * Supports filtering by:
 *   - type (INCOME / EXPENSE)
 *   - category
 *   - date range (startDate, endDate)
 *   - search term (matches description)
 *   - sorting by date, amount, or createdAt
 */
const getRecords = async ({
  page, limit, type, category,
  startDate, endDate, search,
  sortBy = 'date', sortOrder = 'desc',
}) => {
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 10;
  const skip = (pageNum - 1) * limitNum;

  // Build where clause dynamically
  const where = { isDeleted: false };

  if (type) {
    where.type = type;
  }

  if (category) {
    where.category = { equals: category, mode: 'insensitive' };
  }

  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate);
    if (endDate) where.date.lte = new Date(endDate);
  }

  if (search) {
    where.description = { contains: search, mode: 'insensitive' };
  }

  // Build sort order
  const orderBy = {};
  orderBy[sortBy] = sortOrder;

  const [records, total] = await Promise.all([
    prisma.financialRecord.findMany({
      where,
      include: {
        createdBy: {
          select: { id: true, name: true },
        },
      },
      orderBy,
      skip,
      take: limitNum,
    }),
    prisma.financialRecord.count({ where }),
  ]);

  return {
    records,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

/**
 * Get a single financial record by ID.
 */
const getRecordById = async (id) => {
  const record = await prisma.financialRecord.findUnique({
    where: { id },
    include: {
      createdBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  if (!record || record.isDeleted) {
    throw new ApiError(404, 'Financial record not found');
  }

  return record;
};

/**
 * Update an existing financial record.
 * Only admins can update records.
 */
const updateRecord = async (id, data) => {
  // Check if record exists and isn't soft-deleted
  const existing = await prisma.financialRecord.findUnique({
    where: { id },
  });

  if (!existing || existing.isDeleted) {
    throw new ApiError(404, 'Financial record not found');
  }

  // Build update payload — only include fields that were provided
  const updateData = {};
  if (data.amount !== undefined) updateData.amount = data.amount;
  if (data.type !== undefined) updateData.type = data.type;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.date !== undefined) updateData.date = new Date(data.date);
  if (data.description !== undefined) updateData.description = data.description;

  const record = await prisma.financialRecord.update({
    where: { id },
    data: updateData,
    include: {
      createdBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return record;
};

/**
 * Soft delete a financial record.
 *
 * Sets isDeleted to true instead of removing the row.
 * This preserves audit history and data integrity.
 */
const deleteRecord = async (id) => {
  const record = await prisma.financialRecord.findUnique({
    where: { id },
  });

  if (!record) {
    throw new ApiError(404, 'Financial record not found');
  }

  if (record.isDeleted) {
    throw new ApiError(400, 'This record has already been deleted');
  }

  await prisma.financialRecord.update({
    where: { id },
    data: { isDeleted: true },
  });

  return { message: 'Financial record deleted successfully' };
};

module.exports = { createRecord, getRecords, getRecordById, updateRecord, deleteRecord };
