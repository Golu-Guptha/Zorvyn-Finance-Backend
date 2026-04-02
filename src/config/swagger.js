const swaggerJsdoc = require('swagger-jsdoc');
const config = require('./index');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Zorvyn Finance Dashboard API',
      version: '1.0.0',
      description: 'API documentation for Zorvyn Finance Dashboard Backend. \n\n' +
                   '**Role Based Access Control (RBAC)**:\n' +
                   '- **Viewer**: Can read financial records.\n' +
                   '- **Analyst**: Can read financial records and view dashboard analytics.\n' +
                   '- **Admin**: Full access, including user management and CRUD on records.\n\n' +
                   '**Authentication**: JWT Bearer Token required for most routes.',
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token in the format: Bearer <token>',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  // We can document APIs using JSDoc comments in our route files
  apis: ['./src/modules/**/*.routes.js'],
};

const specs = swaggerJsdoc(options);

module.exports = specs;
