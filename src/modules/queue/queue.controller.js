'use strict';

const queueService = require('./queue.service');
const { successResponse } = require('../../shared/utils/response');

const getAll = async (req, res, next) => {
  try {
    const tokens = await queueService.getTokens(req.hospitalId, req.query);
    successResponse(res, tokens);
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const token = await queueService.getTokenById(req.hospitalId, req.params.id);
    successResponse(res, token);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const token = await queueService.generateToken(req.hospitalId, req.body);
    successResponse(res, token, 201);
  } catch (err) { next(err); }
};

const call = async (req, res, next) => {
  try {
    const token = await queueService.callToken(req.hospitalId, req.params.id, req.user.user_id);
    successResponse(res, token);
  } catch (err) { next(err); }
};

const complete = async (req, res, next) => {
  try {
    const token = await queueService.completeToken(req.hospitalId, req.params.id);
    successResponse(res, token);
  } catch (err) { next(err); }
};

const skip = async (req, res, next) => {
  try {
    const token = await queueService.skipToken(req.hospitalId, req.params.id);
    successResponse(res, token);
  } catch (err) { next(err); }
};

const getByPatient = async (req, res, next) => {
  try {
    const tokens = await queueService.getPatientTokens(req.hospitalId, req.params.patientId);
    successResponse(res, tokens);
  } catch (err) { next(err); }
};

const display = async (req, res, next) => {
  try {
    const queue = await queueService.getDisplayQueue(req.hospitalId);
    successResponse(res, queue);
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, create, call, complete, skip, getByPatient, display };
