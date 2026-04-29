'use strict';

const db = require('../../db/pool');

// ── Token CRUD ───────────────────────────────────────────────

const findAll = async (hospitalId, { status, doctor_id, limit = 50, offset = 0 } = {}) => {
  const conditions = ['t.hospital_id = $1'];
  const values = [hospitalId];
  let idx = 2;

  if (status)    { conditions.push(`t.status = $${idx++}`);    values.push(status); }
  if (doctor_id) { conditions.push(`t.doctor_id = $${idx++}`); values.push(doctor_id); }

  values.push(limit, offset);
  const { rows } = await db.query(
    `SELECT t.*,
            u.name  AS patient_name, u.phone AS patient_phone,
            d.is_available AS doctor_available,
            du.name AS doctor_name,
            dept.name AS department_name, dept.code AS department_code
     FROM tokens t
     JOIN users       u    ON u.id   = t.patient_id
     JOIN doctors     d    ON d.id   = t.doctor_id
     JOIN users       du   ON du.id  = d.user_id
     JOIN departments dept ON dept.id = t.department_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY t.position ASC, t.created_at ASC
     LIMIT $${idx++} OFFSET $${idx++}`,
    values
  );
  return rows;
};

const findById = async (hospitalId, id) => {
  const { rows } = await db.query(
    `SELECT t.*,
            u.name  AS patient_name, u.phone AS patient_phone,
            du.name AS doctor_name,
            dept.name AS department_name, dept.code AS department_code
     FROM tokens t
     JOIN users       u    ON u.id   = t.patient_id
     JOIN doctors     d    ON d.id   = t.doctor_id
     JOIN users       du   ON du.id  = d.user_id
     JOIN departments dept ON dept.id = t.department_id
     WHERE t.hospital_id = $1 AND t.id = $2`,
    [hospitalId, id]
  );
  return rows[0] || null;
};

const findByPatient = async (hospitalId, patientId) => {
  const { rows } = await db.query(
    `SELECT t.*, dept.name AS department_name, dept.code AS department_code, du.name AS doctor_name
     FROM tokens t
     JOIN departments dept ON dept.id = t.department_id
     JOIN doctors     d    ON d.id   = t.doctor_id
     JOIN users       du   ON du.id  = d.user_id
     WHERE t.hospital_id = $1 AND t.patient_id = $2
     ORDER BY t.created_at DESC`,
    [hospitalId, patientId]
  );
  return rows;
};

const insert = async (client, { hospital_id, token_no, patient_id, doctor_id, department_id, position, estimated_time }) => {
  const { rows } = await client.query(
    `INSERT INTO tokens (hospital_id, token_no, patient_id, doctor_id, department_id, position, estimated_time)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [hospital_id, token_no, patient_id, doctor_id, department_id, position, estimated_time]
  );
  return rows[0];
};

const updateStatus = async (client, hospitalId, id, { status, called_at }) => {
  const { rows } = await client.query(
    `UPDATE tokens SET status = $1, called_at = $2
     WHERE hospital_id = $3 AND id = $4
     RETURNING *`,
    [status, called_at || null, hospitalId, id]
  );
  return rows[0] || null;
};

// ── Token counter (race-condition safe) ──────────────────────

/**
 * Atomically increment the counter for a department on a given date.
 * Uses SELECT FOR UPDATE to prevent race conditions.
 * Returns the new counter value.
 */
const incrementCounter = async (client, hospitalId, departmentId, date) => {
  // Ensure row exists
  await client.query(
    `INSERT INTO token_counters (hospital_id, department_id, date, last_counter)
     VALUES ($1, $2, $3, 0)
     ON CONFLICT (hospital_id, department_id, date) DO NOTHING`,
    [hospitalId, departmentId, date]
  );

  // Lock the row and increment
  const { rows } = await client.query(
    `UPDATE token_counters
     SET last_counter = last_counter + 1
     WHERE hospital_id = $1 AND department_id = $2 AND date = $3
     RETURNING last_counter`,
    [hospitalId, departmentId, date]
  );
  return rows[0].last_counter;
};

// ── Waiting count per doctor ─────────────────────────────────
const countWaiting = async (hospitalId, doctorId) => {
  const { rows } = await db.query(
    `SELECT COUNT(*) AS cnt FROM tokens
     WHERE hospital_id = $1 AND doctor_id = $2 AND status = 'waiting'`,
    [hospitalId, doctorId]
  );
  return parseInt(rows[0].cnt, 10);
};

// ── Display: current + waiting ───────────────────────────────
const getDisplayQueue = async (hospitalId) => {
  const { rows } = await db.query(
    `SELECT t.id, t.token_no, t.status, t.position, t.estimated_time,
            u.name AS patient_name,
            du.name AS doctor_name,
            dept.name AS department_name, dept.code AS department_code
     FROM tokens t
     JOIN users       u    ON u.id   = t.patient_id
     JOIN doctors     d    ON d.id   = t.doctor_id
     JOIN users       du   ON du.id  = d.user_id
     JOIN departments dept ON dept.id = t.department_id
     WHERE t.hospital_id = $1
       AND t.status IN ('waiting', 'called')
       AND DATE(t.created_at) = CURRENT_DATE
     ORDER BY t.status DESC, t.position ASC
     LIMIT 50`,
    [hospitalId]
  );
  return rows;
};

module.exports = {
  findAll, findById, findByPatient, insert,
  updateStatus, incrementCounter, countWaiting, getDisplayQueue,
};
