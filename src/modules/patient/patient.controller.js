'use strict';

const patientService = require('./patient.service');
const { successResponse } = require('../../shared/utils/response');

const getAll = async (req, res, next) => {
  try {
    const result = await patientService.getAllPatients(req.hospitalId, req.query);
    successResponse(res, result);
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    // Patients can only view their own record
    const id = req.params.id;
    if (req.user.role === 'patient' && req.user.user_id !== id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Access denied' } });
    }
    const patient = await patientService.getPatientById(req.hospitalId, id);
    successResponse(res, patient);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const patient = await patientService.createPatient(req.hospitalId, req.body);
    successResponse(res, patient, 201);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const patient = await patientService.updatePatient(req.hospitalId, req.params.id, req.body);
    successResponse(res, patient);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await patientService.deletePatient(req.hospitalId, req.params.id);
    successResponse(res, { message: 'Patient deleted successfully' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, create, update, remove };
