'use strict';

const Joi = require('joi');

const createTokenSchema = Joi.object({
  patient_id:    Joi.string().uuid().required(),
  doctor_id:     Joi.string().uuid().required(),
  department_id: Joi.string().uuid().required(),
});

const uuidSchema = Joi.object({ id: Joi.string().uuid().required() });

const statusFilterSchema = Joi.object({
  status:     Joi.string().valid('waiting', 'called', 'completed', 'skipped'),
  doctor_id:  Joi.string().uuid(),
  limit:      Joi.number().integer().min(1).max(100),
  offset:     Joi.number().integer().min(0),
});

module.exports = { createTokenSchema, uuidSchema, statusFilterSchema };
