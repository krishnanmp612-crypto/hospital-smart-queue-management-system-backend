'use strict';

const db = require('../../db/pool');

const create = async (clientOrPool, { hospital_id, user_id, message, type = 'general' }) => {
  const runner = clientOrPool || db;
  const { rows } = await runner.query(
    `INSERT INTO notifications (hospital_id, user_id, message, type)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [hospital_id, user_id, message, type]
  );
  return rows[0];
};

const findByUser = async (hospitalId, userId, { limit = 30, offset = 0 } = {}) => {
  const { rows } = await db.query(
    `SELECT * FROM notifications
     WHERE hospital_id = $1 AND user_id = $2
     ORDER BY created_at DESC
     LIMIT $3 OFFSET $4`,
    [hospitalId, userId, limit, offset]
  );
  return rows;
};

const markRead = async (hospitalId, userId, id) => {
  const { rows } = await db.query(
    `UPDATE notifications SET is_read = TRUE
     WHERE hospital_id = $1 AND user_id = $2 AND id = $3
     RETURNING *`,
    [hospitalId, userId, id]
  );
  return rows[0] || null;
};

const markAllRead = async (hospitalId, userId) => {
  const { rowCount } = await db.query(
    `UPDATE notifications SET is_read = TRUE
     WHERE hospital_id = $1 AND user_id = $2 AND is_read = FALSE`,
    [hospitalId, userId]
  );
  return rowCount;
};

const countUnread = async (hospitalId, userId) => {
  const { rows } = await db.query(
    `SELECT COUNT(*) AS cnt FROM notifications
     WHERE hospital_id = $1 AND user_id = $2 AND is_read = FALSE`,
    [hospitalId, userId]
  );
  return parseInt(rows[0].cnt, 10);
};

module.exports = { create, findByUser, markRead, markAllRead, countUnread };
