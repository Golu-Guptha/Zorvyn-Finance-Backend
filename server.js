const app = require('./src/app');
const config = require('./src/config');
const logger = require('./src/config/logger');
const prisma = require('./src/config/database');

/**
 * Start the server after verifying the database connection.
 *
 * We test the DB connection first so we fail fast if
 * PostgreSQL is unreachable, rather than accepting requests
 * that will all error out.
 */
const startServer = async () => {
  try {
    // Verify database connectivity
    await prisma.$connect();
    logger.info('Connected to PostgreSQL database');

    // Start Express server
    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} in ${config.env} mode`);
      logger.info(`Health check: http://localhost:${config.port}/health`);
    });

    // Graceful shutdown — close DB connection when the process exits
    const gracefulShutdown = async (signal) => {
      logger.info(`${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await prisma.$disconnect();
        logger.info('Database connection closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

startServer();
