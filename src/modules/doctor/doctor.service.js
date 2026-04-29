'use strict';

const bcrypt = require('bcryptjs');
const { getClient } = require('../../db/pool');
const authRepo = require('../auth/auth.repository');
const repo = require('./doctor.repository');
const { getIO } = require('../../socket');
const { SOCKET_EVENTS, SOCKET_ROOMS } = require('../../socket/events');

const SALT_ROUNDS = 12;

const getAllDoctors = async (hospitalId, query = {}) => {
  const limit  = Math.min(parseInt(query.limit, 10)  || 50, 100);
  const offset = parseInt(query.offset, 10) || 0;
  return repo.findAll(hospitalId, { limit, offset });
};

const getDoctorById = async (hospitalId, id) => {
  const doctor = await repo.findById(hospitalId, id);
  if (!doctor) {
    const err = new Error('Doctor not found');
    err.statusCode = 404; err.code = 'NOT_FOUND';
    throw err;
  }
  return doctor;
};

/**
 * Creating a doctor also creates a user account (in a transaction).
 */
const createDoctor = async (hospitalId, data) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const password_hash = await bcrypt.hash(data.password, SALT_ROUNDS);

    const user = await authRepo.createUser(client, {
      hospital_id: hospitalId,
      name: data.name,
      phone: data.phone,
      password_hash,
      role: 'doctor',
    });

    const doctor = await repo.create(client, {
      hospital_id:      hospitalId,
      user_id:          user.id,
      department_id:    data.department_id,
      avg_consult_time: data.avg_consult_time || 10,
    });

    await client.query('COMMIT');
    return { ...doctor, name: user.name, phone: user.phone };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const updateDoctor = async (hospitalId, id, data) => {
  const doctor = await repo.update(hospitalId, id, data);
  if (!doctor) {
    const err = new Error('Doctor not found');
    err.statusCode = 404; err.code = 'NOT_FOUND';
    throw err;
  }
  return doctor;
};

const toggleAvailability = async (hospitalId, id, is_available) => {
  const doctor = await repo.update(hospitalId, id, { is_available });
  if (!doctor) {
    const err = new Error('Doctor not found');
    err.statusCode = 404; err.code = 'NOT_FOUND';
    throw err;
  }

  // Emit real-time event
  try {
    getIO()
      .to(SOCKET_ROOMS.hospital(hospitalId))
      .emit(SOCKET_EVENTS.DOCTOR_STATUS_CHANGED, { doctor_id: id, is_available });
  } catch (_) { /* socket not init in test env */ }

  return doctor;
};

const deleteDoctor = async (hospitalId, id) => {
  const deleted = await repo.remove(hospitalId, id);
  if (!deleted) {
    const err = new Error('Doctor not found');
    err.statusCode = 404; err.code = 'NOT_FOUND';
    throw err;
  }
};

module.exports = { getAllDoctors, getDoctorById, createDoctor, updateDoctor, toggleAvailability, deleteDoctor };
