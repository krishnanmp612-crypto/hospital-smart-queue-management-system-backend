'use strict';

const Joi = require('joi');

const createDoctorSchema = Joi.object({
  name:             Joi.string().min(2).max(255).required(),
  phone:            Joi.string().pattern(/^\+?[0-9]{7,15}$/).required(),
  password:         Joi.string().min(8).required(),
  department_id:    Joi.string().uuid().required(),
  avg_consult_time: Joi.number().integer().min(1).max(120).default(10),
});

const updateDoctorSchema = Joi.object({
  name:             Joi.string().min(2).max(255),
  department_id:    Joi.string().uuid(),
  avg_consult_time: Joi.number().integer().min(1).max(120),
}).min(1);

const availabilitySchema = Joi.object({
  is_available: Joi.boolean().required(),
});

const uuidSchema = Joi.object({ id: Joi.string().uuid().required() });

module.exports = { createDoctorSchema, updateDoctorSchema, availabilitySchema, uuidSchema };
