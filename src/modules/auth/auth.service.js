'use strict';

require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getClient } = require('../../db/pool');
const repo = require('./auth.repository');

const SALT_ROUNDS = 12;

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/**
 * Register a new hospital and its first admin user (in a single transaction).
 */
const register = async ({ hospital, admin }) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const newHospital = await repo.createHospital(client, hospital);
    const password_hash = await bcrypt.hash(admin.password, SALT_ROUNDS);

    const newUser = await repo.createUser(client, {
      hospital_id:   newHospital.id,
      name:          admin.name,
      phone:         admin.phone,
      password_hash,
      role:          'admin',
    });

    await client.query('COMMIT');

    const token = signToken({
      user_id:     newUser.id,
      hospital_id: newHospital.id,
      role:        newUser.role,
    });

    return { hospital: newHospital, user: newUser, token };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

/**
 * Authenticate a user and return a JWT.
 */
const login = async (payload = {}) => {
  const { phone, password, hospital_id } = payload;
  const user = await repo.findUserByPhone(hospital_id, phone);
  if (!user) {
    const err = new Error('Invalid phone number or password');
    err.statusCode = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const err = new Error('Invalid phone number or password');
    err.statusCode = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  const token = signToken({
    user_id:     user.id,
    hospital_id: user.hospital_id,
    role:        user.role,
  });

  const { password_hash, ...safeUser } = user;
  return { user: safeUser, token };
};

module.exports = { register, login };
