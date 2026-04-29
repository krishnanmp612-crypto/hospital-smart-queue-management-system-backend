'use strict';

const bcrypt = require('bcryptjs');
const repo = require('./patient.repository');

const SALT_ROUNDS = 12;

const getAllPatients = async (hospitalId, query = {}) => {
  const limit  = Math.min(parseInt(query.limit, 10)  || 50, 100);
  const offset = parseInt(query.offset, 10) || 0;
  const [patients, total] = await Promise.all([
    repo.findAll(hospitalId, { limit, offset }),
    repo.count(hospitalId),
  ]);
  return { patients, total, limit, offset };
};

const getPatientById = async (hospitalId, id) => {
  const patient = await repo.findById(hospitalId, id);
  if (!patient) {
    const err = new Error('Patient not found');
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  return patient;
};

const createPatient = async (hospitalId, data) => {
  const password_hash = await bcrypt.hash(data.password || 'Patient@123', SALT_ROUNDS);
  return repo.create({ hospital_id: hospitalId, ...data, password_hash });
};

const updatePatient = async (hospitalId, id, data) => {
  const patient = await repo.update(hospitalId, id, data);
  if (!patient) {
    const err = new Error('Patient not found');
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  return patient;
};

const deletePatient = async (hospitalId, id) => {
  const deleted = await repo.remove(hospitalId, id);
  if (!deleted) {
    const err = new Error('Patient not found');
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
};

module.exports = { getAllPatients, getPatientById, createPatient, updatePatient, deletePatient };
