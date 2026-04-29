'use strict';

const SOCKET_EVENTS = {
  QUEUE_UPDATE:          'queue:update',
  TOKEN_CALLED:          'token:called',
  TOKEN_COMPLETED:       'token:completed',
  TOKEN_SKIPPED:         'token:skipped',
  DOCTOR_STATUS_CHANGED: 'doctor:status_changed',
  NOTIFICATION_NEW:      'notification:new',
};

const SOCKET_ROOMS = {
  hospital: (id) => `hospital:${id}`,
  doctor:   (id) => `doctor:${id}`,
  patient:  (id) => `patient:${id}`,
  display:  (id) => `display:${id}`,
};

module.exports = { SOCKET_EVENTS, SOCKET_ROOMS };
