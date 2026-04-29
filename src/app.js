'use strict';

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');

const { errorHandler } = require('./shared/middleware/errorHandler');

// ── Route modules ────────────────────────────────────────────
const authRoutes         = require('./modules/auth/auth.routes');
const patientRoutes      = require('./modules/patient/patient.routes');
const doctorRoutes       = require('./modules/doctor/doctor.routes');
const queueRoutes        = require('./modules/queue/queue.routes');
const notificationRoutes = require('./modules/notification/notification.routes');
const adminRoutes        = require('./modules/admin/admin.routes');

const app = express();

// ── Security & logging middleware ─────────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ── Health check ──────────────────────────────────────────────
app.get('/api/health', (_req, res) =>
  res.json({ success: true, message: 'SQMS API is running', timestamp: new Date().toISOString() })
);

// ── API routes ────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/patients',      patientRoutes);
app.use('/api/doctors',       doctorRoutes);
app.use('/api/tokens',        queueRoutes);
app.use('/api/notifications',  notificationRoutes);
app.use('/api/admin',         adminRoutes);

// ── 404 handler ───────────────────────────────────────────────
app.use((_req, res) =>
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route not found' },
  })
);

// ── Global error handler (must be last) ──────────────────────
app.use(errorHandler);

module.exports = app;
