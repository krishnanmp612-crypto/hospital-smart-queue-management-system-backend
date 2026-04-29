'use strict';

const authService = require('./auth.service');
const { successResponse } = require('../../shared/utils/response');

const register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    successResponse(res, result, 201);
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    successResponse(res, result);
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login };
