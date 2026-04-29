'use strict';

const Joi = require('joi');

const registerSchema = Joi.object({
  hospital: Joi.object({
    name:    Joi.string().min(2).max(255).required(),
    address: Joi.string().max(500).optional().allow(''),
  }).required(),
  admin: Joi.object({
    name:     Joi.string().min(2).max(255).required(),
    phone:    Joi.string().pattern(/^\+?[0-9]{7,15}$/).required(),
    password: Joi.string().min(8).required(),
  }).required(),
});

const loginSchema = Joi.object({
  phone:       Joi.string().required(),
  password:    Joi.string().required(),
  hospital_id: Joi.string().uuid().required(),
});

module.exports = { registerSchema, loginSchema };
