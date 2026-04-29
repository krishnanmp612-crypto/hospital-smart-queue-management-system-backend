'use strict';

const notifService = require('./notification.service');
const { successResponse } = require('../../shared/utils/response');

const getAll = async (req, res, next) => {
  try {
    const result = await notifService.getNotifications(
      req.hospitalId,
      req.user.user_id,
      req.query
    );
    successResponse(res, result);
  } catch (err) { next(err); }
};

const markRead = async (req, res, next) => {
  try {
    const notif = await notifService.markOneRead(
      req.hospitalId,
      req.user.user_id,
      req.params.id
    );
    successResponse(res, notif);
  } catch (err) { next(err); }
};

const markAllRead = async (req, res, next) => {
  try {
    const result = await notifService.markAllRead(req.hospitalId, req.user.user_id);
    successResponse(res, result);
  } catch (err) { next(err); }
};

module.exports = { getAll, markRead, markAllRead };
