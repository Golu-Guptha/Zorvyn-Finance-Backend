const Joi = require('joi');

/**
 * Validation schemas for user management endpoints.
 */

const getUsers = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    role: Joi.string().valid('VIEWER', 'ANALYST', 'ADMIN'),
    isActive: Joi.string().valid('true', 'false'),
    search: Joi.string().trim().max(100),
  }),
};

const getUser = {
  params: Joi.object({
    id: Joi.string().uuid().required().messages({
      'string.guid': 'Invalid user ID format',
    }),
  }),
};

const updateUser = {
  params: Joi.object({
    id: Joi.string().uuid().required().messages({
      'string.guid': 'Invalid user ID format',
    }),
  }),
  body: Joi.object({
    name: Joi.string().trim().min(2).max(100).messages({
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name cannot exceed 100 characters',
    }),
    role: Joi.string().valid('VIEWER', 'ANALYST', 'ADMIN').messages({
      'any.only': 'Role must be one of: VIEWER, ANALYST, ADMIN',
    }),
    isActive: Joi.boolean(),
  }).min(1).messages({
    'object.min': 'At least one field is required to update',
  }),
};

const deleteUser = {
  params: Joi.object({
    id: Joi.string().uuid().required().messages({
      'string.guid': 'Invalid user ID format',
    }),
  }),
};

module.exports = { getUsers, getUser, updateUser, deleteUser };
