'use strict';

const { errorResponse } = require('../utils/response');

/**
 * Role-Based Access Control middleware factory.
 * Usage: authorize('admin', 'receptionist')
 * @param {...string} roles Allowed roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'UNAUTHORIZED', 'Not authenticated', 401);
    }
    if (!roles.includes(req.user.role)) {
      return errorResponse(
        res,
        'FORBIDDEN',
        `Role '${req.user.role}' is not allowed to perform this action`,
        403
      );
    }
    next();
  };
};

module.exports = { authorize };
