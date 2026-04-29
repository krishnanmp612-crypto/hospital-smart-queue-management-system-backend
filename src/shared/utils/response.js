'use strict';

/**
 * Send a successful API response.
 * @param {import('express').Response} res
 * @param {*} data
 * @param {number} statusCode
 */
const successResponse = (res, data = null, statusCode = 200) => {
  const body = { success: true };
  if (data !== null) body.data = data;
  return res.status(statusCode).json(body);
};

/**
 * Send a standard error API response.
 * @param {import('express').Response} res
 * @param {string} code   Machine-readable error code
 * @param {string} message Human-readable message
 * @param {number} statusCode
 */
const errorResponse = (res, code, message, statusCode = 400) => {
  return res.status(statusCode).json({
    success: false,
    error: { code, message },
  });
};

module.exports = { successResponse, errorResponse };
