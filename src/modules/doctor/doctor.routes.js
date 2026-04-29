'use strict';

const { Router } = require('express');
const controller = require('./doctor.controller');
const { authenticate } = require('../../shared/middleware/auth');
const { tenantIsolation } = require('../../shared/middleware/tenantIsolation');
const { authorize } = require('../../shared/middleware/rbac');
const { validate } = require('../../shared/middleware/validate');
const { createDoctorSchema, updateDoctorSchema, availabilitySchema, uuidSchema } = require('./doctor.validation');

const router = Router();
router.use(authenticate, tenantIsolation);

router.get('/',    authorize('admin', 'receptionist', 'doctor'),         controller.getAll);
router.get('/:id', authorize('admin', 'receptionist', 'doctor', 'patient'),
                   validate(uuidSchema, 'params'),                        controller.getOne);
router.post('/',   authorize('admin'),
                   validate(createDoctorSchema),                          controller.create);
router.put('/:id', authorize('admin'),
                   validate(uuidSchema, 'params'),
                   validate(updateDoctorSchema),                          controller.update);
router.patch('/:id/availability',
             authorize('admin', 'doctor'),
             validate(uuidSchema, 'params'),
             validate(availabilitySchema),                                controller.setAvailability);
router.delete('/:id', authorize('admin'),
                      validate(uuidSchema, 'params'),                     controller.remove);

module.exports = router;
