const prisma = require('../../config/database');

/**
 * Dashboard analytics service.
 *
 * All queries here work only on non-deleted records (isDeleted: false).
 * These are read-heavy aggregation queries designed to power
 * a frontend dashboard efficiently.
 */

/**
 * Get a high-level financial summary.
 *
 * Returns total income, total expenses, net balance,
 * and the number of records in each category.
 */
const getSummary = async () => {
  const [incomeResult, expenseResult, recordCount] = await Promise.all([
    prisma.financialRecord.aggregate({
      where: { type: 'INCOME', isDeleted: false },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.financialRecord.aggregate({
      where: { type: 'EXPENSE', isDeleted: false },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.financialRecord.count({
      where: { isDeleted: false },
    }),
  ]);

  const totalIncome = Number(incomeResult._sum.amount || 0);
  const totalExpense = Number(expenseResult._sum.amount || 0);

  return {
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
    totalRecords: recordCount,
    incomeCount: incomeResult._count,
    expenseCount: expenseResult._count,
  };
};

/**
 * Get totals grouped by category.
 *
 * Returns each category with its total amount, record count,
 * and whether it's primarily income or expense.
 */
const getCategoryBreakdown = async () => {
  const breakdown = await prisma.financialRecord.groupBy({
    by: ['category', 'type'],
    where: { isDeleted: false },
    _sum: { amount: true },
    _count: true,
    orderBy: { _sum: { amount: 'desc' } },
  });

  // Transform into a cleaner format
  const categories = breakdown.map((item) => ({
    category: item.category,
    type: item.type,
    totalAmount: Number(item._sum.amount || 0),
    count: item._count,
  }));

  return categories;
};

/**
 * Get monthly trends for the last 12 months.
 *
 * Returns income and expense totals per month, which
 * is ideal for rendering a bar or line chart on the frontend.
 */
const getMonthlyTrends = async () => {
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

  const records = await prisma.financialRecord.findMany({
    where: {
      isDeleted: false,
      date: { gte: twelveMonthsAgo },
    },
    select: {
      amount: true,
      type: true,
      date: true,
    },
    orderBy: { date: 'asc' },
  });

  // Group records by year-month
  const monthlyMap = {};

  records.forEach((record) => {
    const date = new Date(record.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    if (!monthlyMap[key]) {
      monthlyMap[key] = { month: key, income: 0, expense: 0 };
    }

    if (record.type === 'INCOME') {
      monthlyMap[key].income += Number(record.amount);
    } else {
      monthlyMap[key].expense += Number(record.amount);
    }
  });

  // Convert to sorted array and add net for each month
  const trends = Object.values(monthlyMap)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((month) => ({
      ...month,
      net: month.income - month.expense,
    }));

  return trends;
};

/**
 * Get the most recent financial activity.
 *
 * Returns the last N records, useful for a "Recent Transactions"
 * widget on the dashboard.
 */
const getRecentActivity = async (limit = 10) => {
  const records = await prisma.financialRecord.findMany({
    where: { isDeleted: false },
    include: {
      createdBy: {
        select: { id: true, name: true },
      },
    },
    orderBy: { date: 'desc' },
    take: parseInt(limit, 10) || 10,
  });

  return records;
};

module.exports = { getSummary, getCategoryBreakdown, getMonthlyTrends, getRecentActivity };
