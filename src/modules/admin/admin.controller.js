'use strict';

const adminService = require('./admin.service');
const { successResponse } = require('../../shared/utils/response');

// ── Hospitals ─────────────────────────────────────────────────
const listHospitals = async (req, res, next) => {
  try { successResponse(res, await adminService.listHospitals()); }
  catch (err) { next(err); }
};

const createHospital = async (req, res, next) => {
  try { successResponse(res, await adminService.addHospital(req.body), 201); }
  catch (err) { next(err); }
};

// ── Departments ───────────────────────────────────────────────
const listDepartments = async (req, res, next) => {
  try { successResponse(res, await adminService.listDepartments(req.hospitalId)); }
  catch (err) { next(err); }
};

const createDepartment = async (req, res, next) => {
  try { successResponse(res, await adminService.addDepartment(req.hospitalId, req.body), 201); }
  catch (err) { next(err); }
};

const updateDepartment = async (req, res, next) => {
  try { successResponse(res, await adminService.editDepartment(req.hospitalId, req.params.id, req.body)); }
  catch (err) { next(err); }
};

const deleteDepartment = async (req, res, next) => {
  try {
    await adminService.removeDepartment(req.hospitalId, req.params.id);
    successResponse(res, { message: 'Department deleted' });
  } catch (err) { next(err); }
};

// ── Users ─────────────────────────────────────────────────────
const listUsers = async (req, res, next) => {
  try { successResponse(res, await adminService.listUsers(req.hospitalId, req.query.role)); }
  catch (err) { next(err); }
};

// ── Analytics ─────────────────────────────────────────────────
const getAnalytics = async (req, res, next) => {
  try { successResponse(res, await adminService.getAnalytics(req.hospitalId)); }
  catch (err) { next(err); }
};

// ── Audit logs ────────────────────────────────────────────────
const getAuditLogs = async (req, res, next) => {
  try { successResponse(res, await adminService.getAuditLogs(req.hospitalId, req.query)); }
  catch (err) { next(err); }
};

module.exports = {
  listHospitals, createHospital,
  listDepartments, createDepartment, updateDepartment, deleteDepartment,
  listUsers, getAnalytics, getAuditLogs,
};
