'use strict';

const { Router } = require('express');
const controller = require('./auth.controller');
const { validate } = require('../../shared/middleware/validate');
const { registerSchema, loginSchema } = require('./auth.validation');

const router = Router();

/**
 * POST /api/auth/register
 * Public — creates a new hospital + admin account
 */
router.post('/register', validate(registerSchema), controller.register);

/**
 * POST /api/auth/login
 * Public — returns JWT
 */
router.post('/login', validate(loginSchema), controller.login);

module.exports = router;
