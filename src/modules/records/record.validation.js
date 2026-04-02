const Joi = require('joi');

/**
 * Validation schemas for financial record endpoints.
 */

const createRecord = {
  body: Joi.object({
    amount: Joi.number()
      .positive()
      .precision(2)
      .required()
      .messages({
        'number.positive': 'Amount must be a positive number',
        'any.required': 'Amount is required',
      }),

    type: Joi.string()
      .valid('INCOME', 'EXPENSE')
      .required()
      .messages({
        'any.only': 'Type must be either INCOME or EXPENSE',
        'any.required': 'Type is required',
      }),

    category: Joi.string()
      .trim()
      .min(2)
      .max(50)
      .required()
      .messages({
        'string.min': 'Category must be at least 2 characters',
        'any.required': 'Category is required',
      }),

    date: Joi.date()
      .iso()
      .required()
      .messages({
        'date.format': 'Date must be in ISO format (YYYY-MM-DD)',
        'any.required': 'Date is required',
      }),

    description: Joi.string()
      .trim()
      .max(500)
      .allow('', null)
      .messages({
        'string.max': 'Description cannot exceed 500 characters',
      }),
  }),
};

const updateRecord = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
  body: Joi.object({
    amount: Joi.number().positive().precision(2),
    type: Joi.string().valid('INCOME', 'EXPENSE'),
    category: Joi.string().trim().min(2).max(50),
    date: Joi.date().iso(),
    description: Joi.string().trim().max(500).allow('', null),
  }).min(1).messages({
    'object.min': 'At least one field is required to update',
  }),
};

const getRecord = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
};

const getRecords = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    type: Joi.string().valid('INCOME', 'EXPENSE'),
    category: Joi.string().trim().max(50),
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')),
    search: Joi.string().trim().max(100),
    sortBy: Joi.string().valid('date', 'amount', 'createdAt').default('date'),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  }),
};

const deleteRecord = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
};

module.exports = { createRecord, updateRecord, getRecord, getRecords, deleteRecord };
