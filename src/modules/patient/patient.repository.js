'use strict';

const db = require('../../db/pool');

const findAll = async (hospitalId, { limit = 50, offset = 0 } = {}) => {
  const { rows } = await db.query(
    `SELECT id, hospital_id, name, phone, role, created_at
     FROM users
     WHERE hospital_id = $1 AND role = 'patient'
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [hospitalId, limit, offset]
  );
  return rows;
};

const findById = async (hospitalId, id) => {
  const { rows } = await db.query(
    `SELECT id, hospital_id, name, phone, role, created_at
     FROM users WHERE hospital_id = $1 AND id = $2 AND role = 'patient'`,
    [hospitalId, id]
  );
  return rows[0] || null;
};

const create = async ({ hospital_id, name, phone, password_hash }) => {
  const { rows } = await db.query(
    `INSERT INTO users (hospital_id, name, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, 'patient')
     RETURNING id, hospital_id, name, phone, role, created_at`,
    [hospital_id, name, phone, password_hash]
  );
  return rows[0];
};

const update = async (hospitalId, id, fields) => {
  const sets = [];
  const values = [];
  let idx = 1;

  if (fields.name)  { sets.push(`name = $${idx++}`);  values.push(fields.name); }
  if (fields.phone) { sets.push(`phone = $${idx++}`); values.push(fields.phone); }

  if (sets.length === 0) return null;

  values.push(hospitalId, id);
  const { rows } = await db.query(
    `UPDATE users SET ${sets.join(', ')}
     WHERE hospital_id = $${idx++} AND id = $${idx++} AND role = 'patient'
     RETURNING id, hospital_id, name, phone, role, created_at`,
    values
  );
  return rows[0] || null;
};

const remove = async (hospitalId, id) => {
  const { rowCount } = await db.query(
    `DELETE FROM users WHERE hospital_id = $1 AND id = $2 AND role = 'patient'`,
    [hospitalId, id]
  );
  return rowCount > 0;
};

const count = async (hospitalId) => {
  const { rows } = await db.query(
    `SELECT COUNT(*) AS total FROM users WHERE hospital_id = $1 AND role = 'patient'`,
    [hospitalId]
  );
  return parseInt(rows[0].total, 10);
};

module.exports = { findAll, findById, create, update, remove, count };
