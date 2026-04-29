'use strict';

const repo = require('./admin.repository');

const listHospitals = () => repo.getAllHospitals();

const addHospital = (data) => repo.createHospital(data);

const listDepartments = (hospitalId) => repo.getDepartments(hospitalId);

const addDepartment = (hospitalId, data) =>
  repo.createDepartment({ hospital_id: hospitalId, ...data });

const editDepartment = async (hospitalId, id, data) => {
  const dept = await repo.updateDepartment(hospitalId, id, data);
  if (!dept) {
    const err = new Error('Department not found');
    err.statusCode = 404; err.code = 'NOT_FOUND';
    throw err;
  }
  return dept;
};

const removeDepartment = async (hospitalId, id) => {
  const deleted = await repo.deleteDepartment(hospitalId, id);
  if (!deleted) {
    const err = new Error('Department not found');
    err.statusCode = 404; err.code = 'NOT_FOUND';
    throw err;
  }
};

const listUsers = (hospitalId, role) => repo.getUsers(hospitalId, role);

const getAnalytics = (hospitalId) => repo.getAnalytics(hospitalId);

const getAuditLogs = (hospitalId, query) =>
  repo.getAuditLogs(hospitalId, {
    limit:  Math.min(parseInt(query?.limit, 10) || 50, 200),
    offset: parseInt(query?.offset, 10) || 0,
  });

module.exports = {
  listHospitals, addHospital,
  listDepartments, addDepartment, editDepartment, removeDepartment,
  listUsers,
  getAnalytics, getAuditLogs,
};
