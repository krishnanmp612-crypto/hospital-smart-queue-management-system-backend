/**
 * Quick smoke-test for SQMS API endpoints.
 * Run: node test_api.js
 * Requires server already running on PORT 5000.
 */
const http = require('http');

const BASE = 'http://localhost:5000';

async function req(method, path, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };
    const r = http.request(opts, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    r.on('error', reject);
    if (payload) r.write(payload);
    r.end();
  });
}

function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅  ${label}`);
  } else {
    console.error(`  ❌  ${label} ${detail}`);
    process.exitCode = 1;
  }
}

async function run() {
  console.log('\n═══ SQMS API Smoke Tests ═══\n');

  // 1. Health check
  const health = await req('GET', '/api/health');
  assert('Health check 200', health.status === 200);
  assert('Health check success=true', health.body.success === true);

  // 2. 404 route
  const notFound = await req('GET', '/api/totally-missing');
  assert('404 handler returns NOT_FOUND code', notFound.body?.error?.code === 'NOT_FOUND');

  // 3. Auth — empty body → validation error (422)
  const emptyLogin = await req('POST', '/api/auth/login', {});
  assert('Login empty body → 422', emptyLogin.status === 422);
  assert('Login empty body → VALIDATION_ERROR', emptyLogin.body?.error?.code === 'VALIDATION_ERROR');

  // 4. Auth — missing hospital_id → validation error
  const partialLogin = await req('POST', '/api/auth/login', { phone: '1234567890', password: 'secret' });
  assert('Login missing hospital_id → 422', partialLogin.status === 422);

  // 5. Auth — register missing fields → validation error
  const badRegister = await req('POST', '/api/auth/register', { hospital: {}, admin: {} });
  assert('Register bad payload → 422', badRegister.status === 422);

  // 6. Protected routes → 401 without token
  for (const path of ['/api/patients', '/api/doctors', '/api/tokens', '/api/notifications', '/api/admin/departments']) {
    const r = await req('GET', path);
    assert(`GET ${path} without token → 401`, r.status === 401, JSON.stringify(r.body));
  }

  // 7. Standard error format check
  const errBody = emptyLogin.body;
  assert('Error format has success=false', errBody.success === false);
  assert('Error format has error.code',    typeof errBody.error?.code    === 'string');
  assert('Error format has error.message', typeof errBody.error?.message === 'string');

  console.log('\n═══════════════════════════\n');
}

run().catch((err) => { console.error('Test runner error:', err.message); process.exit(1); });
