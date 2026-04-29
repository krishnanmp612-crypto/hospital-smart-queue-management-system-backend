# 🏥 SQMS Backend API

**Smart Queue Management System** — Multi-tenant Hospital Queue API built with Node.js, Express, PostgreSQL, and Socket.io.

---

## 📦 Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js v18+ |
| Framework | Express.js |
| Database | PostgreSQL |
| Real-time | Socket.io |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Validation | Joi |
| Security | helmet, cors |
| Logging | morgan + custom logger |

---

## 🏗️ Project Structure

```
SQMS_Backend/
├── server.js                    ← HTTP + Socket.io bootstrap
├── .env                         ← Environment variables (do not commit)
├── .env.example                 ← Template for environment variables
├── src/
│   ├── app.js                   ← Express app setup + all routes
│   ├── db/
│   │   ├── pool.js              ← pg.Pool singleton
│   │   ├── schema.sql           ← Full PostgreSQL schema
│   │   └── migrate.js           ← Migration runner
│   ├── shared/
│   │   ├── constants/
│   │   │   ├── roles.js         ← Role constants
│   │   │   └── tokenStatus.js   ← Token status constants
│   │   ├── middleware/
│   │   │   ├── auth.js          ← JWT verification
│   │   │   ├── tenantIsolation.js ← hospital_id scoping
│   │   │   ├── rbac.js          ← Role-based access control
│   │   │   ├── validate.js      ← Joi validation middleware
│   │   │   └── errorHandler.js  ← Global error handler
│   │   └── utils/
│   │       ├── response.js      ← successResponse / errorResponse
│   │       └── logger.js        ← Structured logger
│   ├── socket/
│   │   ├── index.js             ← Socket.io init + rooms
│   │   └── events.js            ← Event + room name constants
│   └── modules/
│       ├── auth/                ← Register hospital, login
│       ├── patient/             ← Patient CRUD
│       ├── doctor/              ← Doctor CRUD + availability
│       ├── queue/               ← Token generation + lifecycle
│       ├── notification/        ← In-app notifications
│       └── admin/               ← Departments, analytics, audit logs
```

---

## ⚡ Quick Start

### 1. Prerequisites
- Node.js v18+
- PostgreSQL 14+

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment
```bash
copy .env.example .env
# Edit .env with your DB credentials and JWT secret
```

### 4. Create the database
```sql
-- In psql:
CREATE DATABASE sqms_db;
```

### 5. Run migrations
```bash
npm run migrate
```

### 6. Start the server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server starts at **http://localhost:5000**

---

## 🔐 Authentication

All protected endpoints require a Bearer token in the `Authorization` header:
```
Authorization: Bearer <your_jwt_token>
```

The JWT payload contains:
```json
{
  "user_id": "uuid",
  "hospital_id": "uuid",
  "role": "admin | receptionist | doctor | patient | super_admin"
}
```

---

## 📋 API Reference

### Health Check
| Method | Endpoint | Auth |
|--------|----------|------|
| GET | `/api/health` | Public |

---

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Register new hospital + admin |
| POST | `/api/auth/login` | Public | Login, receive JWT |

**Register body:**
```json
{
  "hospital": { "name": "City Hospital", "address": "123 Main St" },
  "admin": { "name": "Dr Admin", "phone": "9876543210", "password": "Admin@123" }
}
```

**Login body:**
```json
{
  "phone": "9876543210",
  "password": "Admin@123",
  "hospital_id": "uuid-of-hospital"
}
```

---

### Patients
| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET | `/api/patients` | admin, receptionist | List all patients |
| GET | `/api/patients/:id` | admin, receptionist, patient (own) | Get patient |
| POST | `/api/patients` | receptionist, admin | Create patient |
| PUT | `/api/patients/:id` | receptionist, admin | Update patient |
| DELETE | `/api/patients/:id` | admin | Delete patient |

---

### Doctors
| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET | `/api/doctors` | admin, receptionist, doctor | List doctors |
| GET | `/api/doctors/:id` | authenticated | Get doctor |
| POST | `/api/doctors` | admin | Create doctor (creates user account too) |
| PUT | `/api/doctors/:id` | admin | Update doctor |
| PATCH | `/api/doctors/:id/availability` | admin, doctor | Toggle availability |
| DELETE | `/api/doctors/:id` | admin | Delete doctor |

---

### Queue / Tokens
| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET | `/api/tokens` | admin, receptionist, doctor | List tokens (filterable) |
| GET | `/api/tokens/display` | authenticated | Display screen queue |
| GET | `/api/tokens/:id` | authenticated | Get token detail |
| POST | `/api/tokens` | receptionist, admin | **Generate token** |
| PATCH | `/api/tokens/:id/call` | doctor | Call patient |
| PATCH | `/api/tokens/:id/complete` | doctor | Mark completed |
| PATCH | `/api/tokens/:id/skip` | doctor | Skip patient |
| GET | `/api/tokens/patient/:patientId` | receptionist, admin, patient | Patient history |

**Generate token body:**
```json
{
  "patient_id": "uuid",
  "doctor_id": "uuid",
  "department_id": "uuid"
}
```

**Token format:** `GEN001`, `ENT042` (department code + 3-digit counter, resets daily)

**Query filters for GET /api/tokens:**
- `?status=waiting|called|completed|skipped`
- `?doctor_id=uuid`
- `?limit=50&offset=0`

---

### Notifications
| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET | `/api/notifications` | authenticated | Get own notifications |
| PATCH | `/api/notifications/:id/read` | authenticated | Mark one as read |
| PATCH | `/api/notifications/read-all` | authenticated | Mark all as read |

---

### Admin
| Method | Endpoint | Roles | Description |
|--------|----------|-------|-------------|
| GET | `/api/admin/hospitals` | super_admin | List all hospitals |
| POST | `/api/admin/hospitals` | super_admin | Create hospital |
| GET | `/api/admin/departments` | admin | List departments |
| POST | `/api/admin/departments` | admin | Create department |
| PUT | `/api/admin/departments/:id` | admin | Update department |
| DELETE | `/api/admin/departments/:id` | admin | Delete department |
| GET | `/api/admin/users` | admin | List staff users |
| GET | `/api/admin/analytics` | admin | Today's queue analytics |
| GET | `/api/admin/audit-logs` | admin | Audit log entries |

---

## 🔄 Real-time (Socket.io)

Connect with a JWT token:
```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'your_jwt_token' }
});
```

Users are automatically joined to:
- `hospital:{id}` — all hospital staff
- `display:{id}` — display screens
- `doctor:{id}` — doctor-specific room
- `patient:{id}` — patient-specific room

**Events emitted by server:**

| Event | Room | Payload |
|-------|------|---------|
| `queue:update` | hospital, display | `{ action, token }` |
| `token:called` | patient, doctor | `{ token }` |
| `token:completed` | hospital | `{ action, token }` |
| `token:skipped` | hospital | `{ action, token }` |
| `doctor:status_changed` | hospital | `{ doctor_id, is_available }` |
| `notification:new` | patient | `{ message }` |

---

## 📐 Standard Response Format

**Success:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable description"
  }
}
```

**Common error codes:**

| Code | HTTP | Meaning |
|------|------|---------|
| `VALIDATION_ERROR` | 422 | Joi schema failed |
| `UNAUTHORIZED` | 401 | No/invalid JWT |
| `TOKEN_EXPIRED` | 401 | JWT expired |
| `FORBIDDEN` | 403 | Insufficient role |
| `NOT_FOUND` | 404 | Resource not found |
| `INVALID_CREDENTIALS` | 401 | Wrong phone/password |
| `DUPLICATE_ENTRY` | 409 | Unique constraint violation |
| `TENANT_REQUIRED` | 403 | Missing hospital context |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

---

## 🗄️ Database Schema

All tables include `hospital_id` for multi-tenant row-level isolation.

```
hospitals → users → doctors ─────────────┐
           ↓                              ↓
      departments ──────────────────→ tokens
                                         ↓
                                   token_counters
                                   notifications
                                   audit_logs
```

---

## 🔒 Multi-Tenant Isolation

Every authenticated request is scoped to `hospital_id` from the JWT:

1. `authenticate` middleware verifies JWT → sets `req.user`
2. `tenantIsolation` middleware extracts `req.user.hospital_id` → sets `req.hospitalId`
3. Every repository query filters by `hospital_id = $1`

Cross-tenant data access is **architecturally impossible** through the API.

---

## 🚀 Next Steps

- [ ] Connect to a live PostgreSQL instance and run `npm run migrate`
- [ ] Set a strong `JWT_SECRET` in `.env`
- [ ] Test with Postman — import the endpoint table above
- [ ] SMS/WhatsApp notifications (Phase 2)
- [ ] Appointment scheduling (Phase 3)
- [ ] Redis adapter for Socket.io horizontal scaling
