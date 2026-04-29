'use strict';

require('dotenv').config();
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { SOCKET_ROOMS } = require('./events');
const logger = require('../shared/utils/logger');

let _io = null;

/**
 * Initialize Socket.io on the HTTP server.
 * @param {import('http').Server} httpServer
 */
const initSocket = (httpServer) => {
  _io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST'],
    },
  });

  // ── Auth middleware ──────────────────────────────────────────
  _io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.query?.token;

    if (!token) {
      // Allow unauthenticated connections for display screens
      socket.user = null;
      return next();
    }

    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch (err) {
      next(new Error('INVALID_TOKEN'));
    }
  });

  // ── Connection handler ───────────────────────────────────────
  _io.on('connection', (socket) => {
    const user = socket.user;
    logger.info(`Socket connected: ${socket.id} | user: ${user?.user_id ?? 'guest'}`);

    if (user) {
      const { user_id, hospital_id, role } = user;

      // All authenticated users join hospital room
      if (hospital_id) {
        socket.join(SOCKET_ROOMS.hospital(hospital_id));
        socket.join(SOCKET_ROOMS.display(hospital_id));
      }

      // Role-specific rooms
      if (role === 'doctor') {
        socket.join(SOCKET_ROOMS.doctor(user_id));
      } else if (role === 'patient') {
        socket.join(SOCKET_ROOMS.patient(user_id));
      }
    }

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  logger.info('Socket.io initialised');
  return _io;
};

/**
 * Get the Socket.io instance (after init).
 */
const getIO = () => {
  if (!_io) throw new Error('Socket.io not initialised — call initSocket first');
  return _io;
};

module.exports = { initSocket, getIO };
