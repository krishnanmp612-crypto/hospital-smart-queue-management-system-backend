'use strict';

const { Router } = require('express');
const controller = require('./queue.controller');
const { authenticate } = require('../../shared/middleware/auth');
const { tenantIsolation } = require('../../shared/middleware/tenantIsolation');
const { authorize } = require('../../shared/middleware/rbac');
const { validate } = require('../../shared/middleware/validate');
const { createTokenSchema, uuidSchema, statusFilterSchema } = require('./queue.validation');

const router = Router();
router.use(authenticate, tenantIsolation);

// Display — all authenticated users (also used by display screens)
router.get('/display', controller.display);

// Token list
router.get('/',
  authorize('admin', 'receptionist', 'doctor'),
  validate(statusFilterSchema, 'query'),
  controller.getAll
);

// Token detail
router.get('/:id',
  authorize('admin', 'receptionist', 'doctor', 'patient'),
  validate(uuidSchema, 'params'),
  controller.getOne
);

// Create token (generate)
router.post('/',
  authorize('receptionist', 'admin'),
  validate(createTokenSchema),
  controller.create
);

// Token lifecycle
router.patch('/:id/call',
  authorize('doctor'),
  validate(uuidSchema, 'params'),
  controller.call
);

router.patch('/:id/complete',
  authorize('doctor'),
  validate(uuidSchema, 'params'),
  controller.complete
);

router.patch('/:id/skip',
  authorize('doctor'),
  validate(uuidSchema, 'params'),
  controller.skip
);

// Patient's own tokens
router.get('/patient/:patientId',
  authorize('receptionist', 'admin', 'patient'),
  controller.getByPatient
);

module.exports = router;
