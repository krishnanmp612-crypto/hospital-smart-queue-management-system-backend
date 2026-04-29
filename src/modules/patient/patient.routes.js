'use strict';

const { Router } = require('express');
const controller = require('./patient.controller');
const { authenticate } = require('../../shared/middleware/auth');
const { tenantIsolation } = require('../../shared/middleware/tenantIsolation');
const { authorize } = require('../../shared/middleware/rbac');
const { validate } = require('../../shared/middleware/validate');
const { createPatientSchema, updatePatientSchema, uuidSchema } = require('./patient.validation');

const router = Router();
router.use(authenticate, tenantIsolation);

router.get('/',    authorize('admin', 'receptionist'),              controller.getAll);
router.get('/:id', authorize('admin', 'receptionist', 'patient'),
                   validate(uuidSchema, 'params'),                  controller.getOne);
router.post('/',   authorize('receptionist', 'admin'),
                   validate(createPatientSchema),                   controller.create);
router.put('/:id', authorize('receptionist', 'admin'),
                   validate(uuidSchema, 'params'),
                   validate(updatePatientSchema),                   controller.update);
router.delete('/:id', authorize('admin'),
                      validate(uuidSchema, 'params'),               controller.remove);

module.exports = router;
