const { PrismaClient } = require('@prisma/client');
const logger = require('./logger');

// Singleton pattern — one Prisma client instance across the app
const prisma = new PrismaClient({
  log: [
    { level: 'error', emit: 'event' },
    { level: 'warn', emit: 'event' },
  ],
});

// Log database errors through Winston instead of console
prisma.$on('error', (event) => {
  logger.error('Database error:', { message: event.message });
});

prisma.$on('warn', (event) => {
  logger.warn('Database warning:', { message: event.message });
});

module.exports = prisma;
