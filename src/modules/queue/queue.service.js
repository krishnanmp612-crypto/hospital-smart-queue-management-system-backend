'use strict';

const { getClient } = require('../../db/pool');
const repo = require('./queue.repository');
const notifRepo = require('../notification/notification.repository');
const { getIO } = require('../../socket');
const { SOCKET_EVENTS, SOCKET_ROOMS } = require('../../socket/events');
const TOKEN_STATUS = require('../../shared/constants/tokenStatus');

// ── Helper ───────────────────────────────────────────────────

const padCounter = (n) => String(n).padStart(3, '0');

const emitQueueUpdate = (hospitalId, payload = {}) => {
  try {
    const io = getIO();
    io.to(SOCKET_ROOMS.hospital(hospitalId)).emit(SOCKET_EVENTS.QUEUE_UPDATE, payload);
    io.to(SOCKET_ROOMS.display(hospitalId)).emit(SOCKET_EVENTS.QUEUE_UPDATE, payload);
  } catch (_) { /* socket not ready in tests */ }
};

// ── Public API ───────────────────────────────────────────────

const getTokens = async (hospitalId, filters) => {
  return repo.findAll(hospitalId, filters);
};

const getTokenById = async (hospitalId, id) => {
  const token = await repo.findById(hospitalId, id);
  if (!token) {
    const err = new Error('Token not found');
    err.statusCode = 404; err.code = 'NOT_FOUND';
    throw err;
  }
  return token;
};

const getPatientTokens = async (hospitalId, patientId) => {
  return repo.findByPatient(hospitalId, patientId);
};

const getDisplayQueue = async (hospitalId) => {
  return repo.getDisplayQueue(hospitalId);
};

/**
 * Generate a new token for a patient.
 * Token format: {DEPT_CODE}{001-999}, daily reset.
 * Uses a transaction with atomic counter increment.
 */
const generateToken = async (hospitalId, { patient_id, doctor_id, department_id }) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Get today's date (YYYY-MM-DD)
    const today = new Date().toISOString().slice(0, 10);

    // 2. Atomic counter increment
    const counter = await repo.incrementCounter(client, hospitalId, department_id, today);

    // 3. Fetch department code
    const { rows: deptRows } = await client.query(
      'SELECT code FROM departments WHERE id = $1 AND hospital_id = $2',
      [department_id, hospitalId]
    );
    if (!deptRows[0]) {
      const err = new Error('Department not found');
      err.statusCode = 404; err.code = 'NOT_FOUND';
      throw err;
    }
    const deptCode = deptRows[0].code.toUpperCase();
    const token_no = `${deptCode}${padCounter(counter)}`;

    // 4. Get position (waiting count + 1)
    const waitingCount = await repo.countWaiting(hospitalId, doctor_id);
    const position = waitingCount + 1;

    // 5. Estimated wait time
    const { rows: docRows } = await client.query(
      'SELECT avg_consult_time FROM doctors WHERE id = $1 AND hospital_id = $2',
      [doctor_id, hospitalId]
    );
    const avgTime = docRows[0]?.avg_consult_time || 10;
    const estimated_time = waitingCount * avgTime;

    // 6. Insert token
    const token = await repo.insert(client, {
      hospital_id: hospitalId,
      token_no,
      patient_id,
      doctor_id,
      department_id,
      position,
      estimated_time,
    });

    // 7. Create notification for patient
    await notifRepo.create(client, {
      hospital_id: hospitalId,
      user_id:     patient_id,
      message:     `Your token ${token_no} has been generated. Estimated wait: ${estimated_time} min.`,
      type:        'queue_update',
    });

    await client.query('COMMIT');

    // 8. Emit real-time updates
    emitQueueUpdate(hospitalId, { action: 'token_created', token });
    try {
      getIO().to(SOCKET_ROOMS.patient(patient_id)).emit(SOCKET_EVENTS.NOTIFICATION_NEW, {
        message: `Your token ${token_no} — Est. wait: ${estimated_time} min`,
      });
    } catch (_) {}

    return token;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

/**
 * Doctor calls the next patient.
 */
const callToken = async (hospitalId, tokenId, doctorId) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const token = await repo.updateStatus(client, hospitalId, tokenId, {
      status:    TOKEN_STATUS.CALLED,
      called_at: new Date(),
    });
    if (!token) {
      const err = new Error('Token not found'); err.statusCode = 404; err.code = 'NOT_FOUND';
      throw err;
    }

    // Notify patient
    await notifRepo.create(client, {
      hospital_id: hospitalId,
      user_id:     token.patient_id,
      message:     `Token ${token.token_no} — Please proceed to the doctor's room.`,
      type:        'token_called',
    });

    await client.query('COMMIT');

    // Socket emissions
    emitQueueUpdate(hospitalId, { action: 'token_called', token });
    try {
      const io = getIO();
      io.to(SOCKET_ROOMS.patient(token.patient_id)).emit(SOCKET_EVENTS.TOKEN_CALLED, { token });
      io.to(SOCKET_ROOMS.doctor(doctorId)).emit(SOCKET_EVENTS.TOKEN_CALLED, { token });
      io.to(SOCKET_ROOMS.patient(token.patient_id)).emit(SOCKET_EVENTS.NOTIFICATION_NEW, {
        message: `Token ${token.token_no} — Please proceed to the doctor's room.`,
      });
    } catch (_) {}

    return token;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

/**
 * Doctor marks consultation complete.
 */
const completeToken = async (hospitalId, tokenId) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const token = await repo.updateStatus(client, hospitalId, tokenId, {
      status: TOKEN_STATUS.COMPLETED,
    });
    if (!token) {
      const err = new Error('Token not found'); err.statusCode = 404; err.code = 'NOT_FOUND';
      throw err;
    }
    await client.query('COMMIT');
    emitQueueUpdate(hospitalId, { action: 'token_completed', token });
    return token;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

/**
 * Doctor skips a patient.
 */
const skipToken = async (hospitalId, tokenId) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const token = await repo.updateStatus(client, hospitalId, tokenId, {
      status: TOKEN_STATUS.SKIPPED,
    });
    if (!token) {
      const err = new Error('Token not found'); err.statusCode = 404; err.code = 'NOT_FOUND';
      throw err;
    }

    await notifRepo.create(client, {
      hospital_id: hospitalId,
      user_id:     token.patient_id,
      message:     `Token ${token.token_no} was skipped. Please check with the receptionist.`,
      type:        'general',
    });

    await client.query('COMMIT');
    emitQueueUpdate(hospitalId, { action: 'token_skipped', token });
    try {
      getIO().to(SOCKET_ROOMS.patient(token.patient_id)).emit(SOCKET_EVENTS.NOTIFICATION_NEW, {
        message: `Token ${token.token_no} was skipped.`,
      });
    } catch (_) {}
    return token;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = {
  getTokens, getTokenById, getPatientTokens, getDisplayQueue,
  generateToken, callToken, completeToken, skipToken,
};
