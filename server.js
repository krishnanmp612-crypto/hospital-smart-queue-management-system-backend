'use strict';

require('dotenv').config();
const http = require('http');
const app  = require('./src/app');
const { initSocket } = require('./src/socket');
const logger = require('./src/shared/utils/logger');

const PORT = parseInt(process.env.PORT, 10) || 5000;

// Create HTTP server and attach Socket.io
const httpServer = http.createServer(app);
initSocket(httpServer);

// Start listening
httpServer.listen(PORT, () => {
  logger.info(`SQMS Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
  logger.info(`Health check: http://localhost:${PORT}/api/health`);
});

// Graceful shutdown
const shutdown = async (signal) => {
  logger.info(`${signal} received — shutting down gracefully...`);
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('uncaughtException',  (err) => { logger.error('Uncaught exception:', err); process.exit(1); });
process.on('unhandledRejection', (err) => { logger.error('Unhandled rejection:', err); process.exit(1); });
