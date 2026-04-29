'use strict';

const db = require('../../db/pool');

const findAll = async (hospitalId, { limit = 50, offset = 0 } = {}) => {
  const { rows } = await db.query(
    `SELECT d.id, d.hospital_id, d.user_id, d.department_id, d.is_available, d.avg_consult_time, d.created_at,
            u.name, u.phone,
            dept.name AS department_name, dept.code AS department_code
     FROM doctors d
     JOIN users       u    ON u.id   = d.user_id
     JOIN departments dept ON dept.id = d.department_id
     WHERE d.hospital_id = $1
     ORDER BY u.name
     LIMIT $2 OFFSET $3`,
    [hospitalId, limit, offset]
  );
  return rows;
};

const findById = async (hospitalId, id) => {
  const { rows } = await db.query(
    `SELECT d.id, d.hospital_id, d.user_id, d.department_id, d.is_available, d.avg_consult_time, d.created_at,
            u.name, u.phone,
            dept.name AS department_name, dept.code AS department_code
     FROM doctors d
     JOIN users       u    ON u.id   = d.user_id
     JOIN departments dept ON dept.id = d.department_id
     WHERE d.hospital_id = $1 AND d.id = $2`,
    [hospitalId, id]
  );
  return rows[0] || null;
};

const findByUserId = async (hospitalId, userId) => {
  const { rows } = await db.query(
    'SELECT * FROM doctors WHERE hospital_id = $1 AND user_id = $2',
    [hospitalId, userId]
  );
  return rows[0] || null;
};

const create = async (client, { hospital_id, user_id, department_id, avg_consult_time }) => {
  const { rows } = await client.query(
    `INSERT INTO doctors (hospital_id, user_id, department_id, avg_consult_time)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [hospital_id, user_id, department_id, avg_consult_time]
  );
  return rows[0];
};

const update = async (hospitalId, id, fields) => {
  const sets = [];
  const values = [];
  let idx = 1;

  if (fields.department_id    !== undefined) { sets.push(`department_id = $${idx++}`);    values.push(fields.department_id); }
  if (fields.avg_consult_time !== undefined) { sets.push(`avg_consult_time = $${idx++}`); values.push(fields.avg_consult_time); }
  if (fields.is_available     !== undefined) { sets.push(`is_available = $${idx++}`);     values.push(fields.is_available); }

  if (sets.length === 0) return null;
  values.push(hospitalId, id);

  const { rows } = await db.query(
    `UPDATE doctors SET ${sets.join(', ')}
     WHERE hospital_id = $${idx++} AND id = $${idx++}
     RETURNING *`,
    values
  );
  return rows[0] || null;
};

const remove = async (hospitalId, id) => {
  const { rowCount } = await db.query(
    'DELETE FROM doctors WHERE hospital_id = $1 AND id = $2',
    [hospitalId, id]
  );
  return rowCount > 0;
};

module.exports = { findAll, findById, findByUserId, create, update, remove };
