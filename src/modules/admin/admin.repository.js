'use strict';

const db = require('../../db/pool');

// ── Hospitals (super_admin) ───────────────────────────────────
const getAllHospitals = async () => {
  const { rows } = await db.query('SELECT * FROM hospitals ORDER BY created_at DESC');
  return rows;
};

const createHospital = async ({ name, address }) => {
  const { rows } = await db.query(
    'INSERT INTO hospitals (name, address) VALUES ($1, $2) RETURNING *',
    [name, address || null]
  );
  return rows[0];
};

// ── Departments ───────────────────────────────────────────────
const getDepartments = async (hospitalId) => {
  const { rows } = await db.query(
    'SELECT * FROM departments WHERE hospital_id = $1 ORDER BY name',
    [hospitalId]
  );
  return rows;
};

const createDepartment = async ({ hospital_id, name, code }) => {
  const { rows } = await db.query(
    'INSERT INTO departments (hospital_id, name, code) VALUES ($1, $2, $3) RETURNING *',
    [hospital_id, name, code.toUpperCase()]
  );
  return rows[0];
};

const updateDepartment = async (hospitalId, id, { name, code }) => {
  const sets = [], values = [];
  let idx = 1;
  if (name) { sets.push(`name = $${idx++}`); values.push(name); }
  if (code) { sets.push(`code = $${idx++}`); values.push(code.toUpperCase()); }
  if (!sets.length) return null;
  values.push(hospitalId, id);
  const { rows } = await db.query(
    `UPDATE departments SET ${sets.join(', ')} WHERE hospital_id = $${idx++} AND id = $${idx++} RETURNING *`,
    values
  );
  return rows[0] || null;
};

const deleteDepartment = async (hospitalId, id) => {
  const { rowCount } = await db.query(
    'DELETE FROM departments WHERE hospital_id = $1 AND id = $2',
    [hospitalId, id]
  );
  return rowCount > 0;
};

// ── Users (staff management) ──────────────────────────────────
const getUsers = async (hospitalId, role) => {
  const cond = role ? 'AND role = $2' : '';
  const vals = role ? [hospitalId, role] : [hospitalId];
  const { rows } = await db.query(
    `SELECT id, hospital_id, name, phone, role, created_at FROM users
     WHERE hospital_id = $1 ${cond} ORDER BY role, name`,
    vals
  );
  return rows;
};

// ── Analytics ─────────────────────────────────────────────────
const getAnalytics = async (hospitalId) => {
  const today = new Date().toISOString().slice(0, 10);
  const { rows } = await db.query(
    `SELECT
       COUNT(*)                                          AS total_tokens,
       COUNT(*) FILTER (WHERE status = 'waiting')       AS waiting,
       COUNT(*) FILTER (WHERE status = 'called')        AS called,
       COUNT(*) FILTER (WHERE status = 'completed')     AS completed,
       COUNT(*) FILTER (WHERE status = 'skipped')       AS skipped,
       ROUND(AVG(EXTRACT(EPOCH FROM (called_at - created_at))/60)::numeric, 1) AS avg_wait_minutes
     FROM tokens
     WHERE hospital_id = $1 AND DATE(created_at) = $2`,
    [hospitalId, today]
  );
  return rows[0];
};

// ── Audit logs ────────────────────────────────────────────────
const getAuditLogs = async (hospitalId, { limit = 50, offset = 0 } = {}) => {
  const { rows } = await db.query(
    `SELECT al.*, u.name AS performed_by_name
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.performed_by
     WHERE al.hospital_id = $1
     ORDER BY al.created_at DESC
     LIMIT $2 OFFSET $3`,
    [hospitalId, limit, offset]
  );
  return rows;
};

const createAuditLog = async ({ hospital_id, action, performed_by, metadata }) => {
  await db.query(
    'INSERT INTO audit_logs (hospital_id, action, performed_by, metadata) VALUES ($1, $2, $3, $4)',
    [hospital_id, action, performed_by, metadata ? JSON.stringify(metadata) : null]
  );
};

module.exports = {
  getAllHospitals, createHospital,
  getDepartments, createDepartment, updateDepartment, deleteDepartment,
  getUsers,
  getAnalytics, getAuditLogs, createAuditLog,
};
