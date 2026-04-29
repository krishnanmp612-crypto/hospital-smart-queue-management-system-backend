'use strict';

const Joi = require('joi');

const createPatientSchema = Joi.object({
  name:     Joi.string().min(2).max(255).required(),
  phone:    Joi.string().pattern(/^\+?[0-9]{7,15}$/).required(),
  password: Joi.string().min(6).default('Patient@123'),
});

const updatePatientSchema = Joi.object({
  name:  Joi.string().min(2).max(255),
  phone: Joi.string().pattern(/^\+?[0-9]{7,15}$/),
}).min(1);

const uuidSchema = Joi.object({ id: Joi.string().uuid().required() });

module.exports = { createPatientSchema, updatePatientSchema, uuidSchema };
