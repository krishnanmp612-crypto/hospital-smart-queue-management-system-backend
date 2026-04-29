'use strict';

const doctorService = require('./doctor.service');
const { successResponse } = require('../../shared/utils/response');

const getAll = async (req, res, next) => {
  try {
    const doctors = await doctorService.getAllDoctors(req.hospitalId, req.query);
    successResponse(res, doctors);
  } catch (err) { next(err); }
};

const getOne = async (req, res, next) => {
  try {
    const doctor = await doctorService.getDoctorById(req.hospitalId, req.params.id);
    successResponse(res, doctor);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const doctor = await doctorService.createDoctor(req.hospitalId, req.body);
    successResponse(res, doctor, 201);
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const doctor = await doctorService.updateDoctor(req.hospitalId, req.params.id, req.body);
    successResponse(res, doctor);
  } catch (err) { next(err); }
};

const setAvailability = async (req, res, next) => {
  try {
    const doctor = await doctorService.toggleAvailability(
      req.hospitalId,
      req.params.id,
      req.body.is_available
    );
    successResponse(res, doctor);
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await doctorService.deleteDoctor(req.hospitalId, req.params.id);
    successResponse(res, { message: 'Doctor deleted successfully' });
  } catch (err) { next(err); }
};

module.exports = { getAll, getOne, create, update, setAvailability, remove };
