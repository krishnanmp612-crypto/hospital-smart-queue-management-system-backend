'use strict';

require('dotenv').config();
const { Pool } = require('pg');
const logger = require('../shared/utils/logger');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'sqms_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20,                // max pool size
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('connect', () => logger.info('PostgreSQL pool: new client connected'));
pool.on('error', (err) => logger.error('PostgreSQL pool error:', err.message));

/**
 * Run a single parameterised query.
 * @param {string} text  SQL string
 * @param {Array}  params Query parameters
 */
const query = (text, params) => pool.query(text, params);

/**
 * Grab a client from the pool for transaction use.
 * Remember to call client.release() when done.
 */
const getClient = () => pool.connect();

module.exports = { query, getClient, pool };
