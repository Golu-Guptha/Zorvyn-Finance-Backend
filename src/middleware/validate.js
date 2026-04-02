const ApiError = require('../utils/ApiError');

/**
 * Joi validation middleware factory.
 *
 * Takes a schema object with optional `body`, `query`, and `params` keys,
 * validates the corresponding parts of the request, and either passes
 * control to the next handler or throws a 400 error with details.
 *
 * Usage:
 *   router.post('/register', validate(authValidation.register), controller.register);
 */
const validate = (schema) => {
  return (req, res, next) => {
    const errors = [];

    // Validate each part of the request that has a schema defined
    for (const key of ['body', 'query', 'params']) {
      if (schema[key]) {
        const { error, value } = schema[key].validate(req[key], {
          abortEarly: false,   // Collect all errors, not just the first
          stripUnknown: true,  // Remove fields not in the schema
        });

        if (error) {
          const messages = error.details.map((detail) => detail.message);
          errors.push(...messages);
        } else {
          // Replace request data with validated (and sanitized) values
          req[key] = value;
        }
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(400, errors.join('. ')));
    }

    next();
  };
};

module.exports = validate;
