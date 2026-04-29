'use strict';

const { Router } = require('express');
const controller = require('./notification.controller');
const { authenticate } = require('../../shared/middleware/auth');
const { tenantIsolation } = require('../../shared/middleware/tenantIsolation');

const router = Router();
router.use(authenticate, tenantIsolation);

router.get('/',                    controller.getAll);
router.patch('/:id/read',          controller.markRead);
router.patch('/read-all',          controller.markAllRead);

module.exports = router;
