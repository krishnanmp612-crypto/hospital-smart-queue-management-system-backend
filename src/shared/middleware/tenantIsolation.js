'use strict';

const { errorResponse } = require('../utils/response');

/**
 * Ensures every request is scoped to the correct hospital.
 * Must run AFTER authenticate middleware.
 * Attaches req.hospitalId for convenience.
 */
const tenantIsolation = (req, res, next) => {
  if (!req.user || !req.user.hospital_id) {
    // super_admin has no hospital scope — allow through
    if (req.user && req.user.role === 'super_admin') {
      req.hospitalId = null;
      return next();
    }
    return errorResponse(res, 'TENANT_REQUIRED', 'Hospital context missing', 403);
  }
  req.hospitalId = req.user.hospital_id;
  next();
};

module.exports = { tenantIsolation };
