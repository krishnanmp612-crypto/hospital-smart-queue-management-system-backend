'use strict';

const db = require('../../db/pool');

const findUserByPhone = async (hospitalId, phone) => {
  const { rows } = await db.query(
    'SELECT * FROM users WHERE hospital_id = $1 AND phone = $2 LIMIT 1',
    [hospitalId, phone]
  );
  return rows[0] || null;
};

const findUserById = async (id) => {
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] || null;
};

const createHospital = async (client, { name, address }) => {
  const { rows } = await client.query(
    'INSERT INTO hospitals (name, address) VALUES ($1, $2) RETURNING *',
    [name, address || null]
  );
  return rows[0];
};

const createUser = async (client, { hospital_id, name, phone, password_hash, role }) => {
  const { rows } = await client.query(
    `INSERT INTO users (hospital_id, name, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, $5) RETURNING id, hospital_id, name, phone, role, created_at`,
    [hospital_id, name, phone, password_hash, role]
  );
  return rows[0];
};

module.exports = { findUserByPhone, findUserById, createHospital, createUser };
