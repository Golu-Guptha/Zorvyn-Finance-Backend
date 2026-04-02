const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

/**
 * Seed the database with initial data:
 * - 3 users (one per role: admin, analyst, viewer)
 * - 15 sample financial records across different categories
 *
 * This makes it easy to demo and test the API immediately
 * after setup without manually creating data first.
 */
async function main() {
  console.log('Seeding database...\n');

  // ─── Create Users ────────────────────────────────────
  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@zorvyn.com' },
    update: {},
    create: {
      name: 'Aarav Sharma',
      email: 'admin@zorvyn.com',
      password: hashedPassword,
      role: 'ADMIN',
      isActive: true,
    },
  });

  const analyst = await prisma.user.upsert({
    where: { email: 'analyst@zorvyn.com' },
    update: {},
    create: {
      name: 'Priya Gupta',
      email: 'analyst@zorvyn.com',
      password: hashedPassword,
      role: 'ANALYST',
      isActive: true,
    },
  });

  const viewer = await prisma.user.upsert({
    where: { email: 'viewer@zorvyn.com' },
    update: {},
    create: {
      name: 'Rohan Mehta',
      email: 'viewer@zorvyn.com',
      password: hashedPassword,
      role: 'VIEWER',
      isActive: true,
    },
  });

  console.log('Users created:');
  console.log(`  Admin:   ${admin.email} (${admin.role})`);
  console.log(`  Analyst: ${analyst.email} (${analyst.role})`);
  console.log(`  Viewer:  ${viewer.email} (${viewer.role})`);
  console.log(`  Password for all: password123\n`);

  // ─── Create Financial Records ────────────────────────
  const records = [
    { amount: 85000, type: 'INCOME', category: 'Salary', date: '2025-03-01', description: 'Monthly salary — March 2025' },
    { amount: 15000, type: 'INCOME', category: 'Freelance', date: '2025-03-05', description: 'Website redesign project' },
    { amount: 2500, type: 'EXPENSE', category: 'Utilities', date: '2025-03-03', description: 'Electricity and water bill' },
    { amount: 12000, type: 'EXPENSE', category: 'Rent', date: '2025-03-01', description: 'Office space rent' },
    { amount: 4500, type: 'EXPENSE', category: 'Food', date: '2025-03-07', description: 'Team lunch and groceries' },
    { amount: 3200, type: 'EXPENSE', category: 'Travel', date: '2025-03-10', description: 'Client meeting travel' },
    { amount: 25000, type: 'INCOME', category: 'Investment', date: '2025-02-15', description: 'Stock dividends — Q1' },
    { amount: 8000, type: 'EXPENSE', category: 'Software', date: '2025-02-20', description: 'Annual SaaS subscriptions' },
    { amount: 90000, type: 'INCOME', category: 'Salary', date: '2025-02-01', description: 'Monthly salary — February 2025' },
    { amount: 6500, type: 'EXPENSE', category: 'Marketing', date: '2025-02-10', description: 'Social media ads campaign' },
    { amount: 1800, type: 'EXPENSE', category: 'Utilities', date: '2025-02-03', description: 'Internet and phone bill' },
    { amount: 45000, type: 'INCOME', category: 'Consulting', date: '2025-01-20', description: 'Consulting retainer — January' },
    { amount: 7500, type: 'EXPENSE', category: 'Equipment', date: '2025-01-15', description: 'New monitor and keyboard' },
    { amount: 85000, type: 'INCOME', category: 'Salary', date: '2025-01-01', description: 'Monthly salary — January 2025' },
    { amount: 3000, type: 'EXPENSE', category: 'Food', date: '2025-01-12', description: 'Office snacks and coffee supplies' },
  ];

  // Delete existing records to avoid duplicates on re-seed
  await prisma.financialRecord.deleteMany({});

  for (const record of records) {
    await prisma.financialRecord.create({
      data: {
        amount: record.amount,
        type: record.type,
        category: record.category,
        date: new Date(record.date),
        description: record.description,
        createdById: admin.id,
      },
    });
  }

  console.log(`Financial records created: ${records.length} entries`);
  console.log('  Categories: Salary, Freelance, Utilities, Rent, Food, Travel, Investment, Software, Marketing, Consulting, Equipment');
  console.log('\nSeeding complete!');
}

main()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
