'use strict';

const Joi = require('joi');

const hospitalSchema = Joi.object({
  name:    Joi.string().min(2).max(255).required(),
  address: Joi.string().max(500).optional().allow(''),
});

const departmentSchema = Joi.object({
  name: Joi.string().min(2).max(255).required(),
  code: Joi.string().min(2).max(10).uppercase().required(),
});

const updateDeptSchema = Joi.object({
  name: Joi.string().min(2).max(255),
  code: Joi.string().min(2).max(10).uppercase(),
}).min(1);

const uuidSchema = Joi.object({ id: Joi.string().uuid().required() });

module.exports = { hospitalSchema, departmentSchema, updateDeptSchema, uuidSchema };
