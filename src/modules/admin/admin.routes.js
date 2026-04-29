'use strict';

const { Router } = require('express');
const controller = require('./admin.controller');
const { authenticate } = require('../../shared/middleware/auth');
const { tenantIsolation } = require('../../shared/middleware/tenantIsolation');
const { authorize } = require('../../shared/middleware/rbac');
const { validate } = require('../../shared/middleware/validate');
const { hospitalSchema, departmentSchema, updateDeptSchema, uuidSchema } = require('./admin.validation');

const router = Router();
router.use(authenticate, tenantIsolation);

// ── Hospitals (super_admin only) ──────────────────────────────
router.get('/hospitals',  authorize('super_admin'), controller.listHospitals);
router.post('/hospitals', authorize('super_admin'),
  validate(hospitalSchema), controller.createHospital);

// ── Departments ───────────────────────────────────────────────
router.get('/departments',    authorize('admin', 'super_admin'), controller.listDepartments);
router.post('/departments',   authorize('admin'),
  validate(departmentSchema), controller.createDepartment);
router.put('/departments/:id', authorize('admin'),
  validate(uuidSchema, 'params'), validate(updateDeptSchema), controller.updateDepartment);
router.delete('/departments/:id', authorize('admin'),
  validate(uuidSchema, 'params'), controller.deleteDepartment);

// ── Users ─────────────────────────────────────────────────────
router.get('/users', authorize('admin'), controller.listUsers);

// ── Analytics ─────────────────────────────────────────────────
router.get('/analytics', authorize('admin'), controller.getAnalytics);

// ── Audit logs ────────────────────────────────────────────────
router.get('/audit-logs', authorize('admin', 'super_admin'), controller.getAuditLogs);

module.exports = router;
