'use strict';

const { errorResponse } = require('../utils/response');

/**
 * Validate req.body against a Joi schema.
 * @param {import('joi').Schema} schema
 * @param {'body'|'params'|'query'} target  defaults to 'body'
 */
const validate = (schema, target = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[target], { abortEarly: false });
    if (error) {
      const message = error.details.map((d) => d.message).join('; ');
      return errorResponse(res, 'VALIDATION_ERROR', message, 422);
    }
    req[target] = value; // replace with sanitised value
    next();
  };
};

module.exports = { validate };
