'use strict';

const repo = require('./notification.repository');

const getNotifications = async (hospitalId, userId, query = {}) => {
  const limit  = Math.min(parseInt(query.limit, 10)  || 30, 100);
  const offset = parseInt(query.offset, 10) || 0;
  const [notifications, unreadCount] = await Promise.all([
    repo.findByUser(hospitalId, userId, { limit, offset }),
    repo.countUnread(hospitalId, userId),
  ]);
  return { notifications, unreadCount, limit, offset };
};

const markOneRead = async (hospitalId, userId, id) => {
  const notif = await repo.markRead(hospitalId, userId, id);
  if (!notif) {
    const err = new Error('Notification not found');
    err.statusCode = 404; err.code = 'NOT_FOUND';
    throw err;
  }
  return notif;
};

const markAllRead = async (hospitalId, userId) => {
  const count = await repo.markAllRead(hospitalId, userId);
  return { updated: count };
};

module.exports = { getNotifications, markOneRead, markAllRead };
