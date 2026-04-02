const prisma = require('../../config/database');
const ApiError = require('../../utils/ApiError');

/**
 * User management service — handles all user-related business logic.
 *
 * Only admins should be able to call these methods.
 * Authorization is enforced at the route level using middleware.
 */

/**
 * Get a paginated list of users with optional filters.
 *
 * Supports filtering by role, active status, and a search
 * term that matches against name or email.
 */
const getUsers = async ({ page, limit, role, isActive, search }) => {
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 10;
  const skip = (pageNum - 1) * limitNum;

  // Build filter conditions dynamically
  const where = {};

  if (role) {
    where.role = role;
  }

  if (isActive !== undefined) {
    where.isActive = isActive === 'true';
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  // Run count and data fetch in parallel for efficiency
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

/**
 * Get a single user by ID.
 */
const getUserById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: { records: true },
      },
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Flatten the _count field for a cleaner response
  const { _count, ...userData } = user;
  return { ...userData, totalRecords: _count.records };
};

/**
 * Update user details (name, role, active status).
 *
 * Admins cannot deactivate their own account to prevent
 * locking themselves out of the system.
 */
const updateUser = async (id, data, requestingUserId) => {
  // Check if user exists
  const existingUser = await prisma.user.findUnique({
    where: { id },
  });

  if (!existingUser) {
    throw new ApiError(404, 'User not found');
  }

  // Prevent admin from deactivating themselves
  if (id === requestingUserId && data.isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own account');
  }

  // Prevent admin from demoting themselves
  if (id === requestingUserId && data.role && data.role !== 'ADMIN') {
    throw new ApiError(400, 'You cannot change your own role');
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data,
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

  return updatedUser;
};

/**
 * Soft delete a user by deactivating their account.
 *
 * We don't actually remove the row — we set isActive to false.
 * This preserves data integrity for financial records they created.
 */
const deleteUser = async (id, requestingUserId) => {
  // Can't delete yourself
  if (id === requestingUserId) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  const user = await prisma.user.findUnique({
    where: { id },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (!user.isActive) {
    throw new ApiError(400, 'User is already deactivated');
  }

  await prisma.user.update({
    where: { id },
    data: { isActive: false },
  });

  return { message: 'User deactivated successfully' };
};

module.exports = { getUsers, getUserById, updateUser, deleteUser };
