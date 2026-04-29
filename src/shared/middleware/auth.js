'use strict';

require('dotenv').config();
const jwt = require('jsonwebtoken');
const { errorResponse } = require('../utils/response');

/**
 * Verifies the Bearer JWT and populates req.user.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(res, 'UNAUTHORIZED', 'No token provided', 401);
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { user_id, hospital_id, role }
    next();
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    return errorResponse(res, code, err.message, 401);
  }
};

module.exports = { authenticate };
