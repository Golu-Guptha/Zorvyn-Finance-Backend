# Zorvyn Finance Dashboard — Backend API

> A professional, production-ready REST API for a finance dashboard built with **Node.js, Express, PostgreSQL (Prisma ORM), and JWT authentication**. Designed with clean architecture, comprehensive role-based access control, and real-world reliability patterns.

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Architecture & Design](#architecture--design)
3. [Database & Data Modeling](#database--data-modeling)
4. [API Reference](#api-reference)
5. [Access Control (RBAC)](#access-control-rbac)
6. [Validation & Error Handling](#validation--error-handling)
7. [Security](#security)
8. [Testing](#testing)
9. [Assumptions & Tradeoffs](#assumptions--tradeoffs)
10. [Tech Stack](#tech-stack)

---

## Quick Start

### Prerequisites
- Node.js v18+
- PostgreSQL running locally (configured for port `5433` — adjust in `.env` if needed)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env — set DATABASE_URL, JWT_SECRET, PORT

# 3. Run database migrations
npx prisma migrate dev

# 4. Seed demo data (3 users + 15 financial records)
npm run db:seed

# 5. Start the server
node server.js
```

The server starts at **`http://localhost:3000`**

### Interactive API Docs (Swagger UI)
```
http://localhost:3000/api-docs
```

### Demo Credentials (from seed)

| Role    | Email                    | Password      | Access Level |
|---------|--------------------------|---------------|--------------|
| Admin   | admin@zorvyn.com         | password123   | Full access  |
| Analyst | analyst@zorvyn.com       | password123   | Read + Analytics |
| Viewer  | viewer@zorvyn.com        | password123   | Records read-only |

---

## Architecture & Design

### Criterion 1 — Backend Design: Domain-Module Structure

The project avoids the common anti-pattern of grouping files by technical type (a flat `controllers/`, `services/`, `routes/` hierarchy). Instead, it uses a **feature-based module structure** where every domain owns all its layers together:

```
src/
├── config/           # Environment, DB connection, logger, swagger
│   ├── index.js      # Centralised config (reads from .env)
│   ├── database.js   # Prisma client singleton
│   ├── logger.js     # Winston logger (file + console)
│   └── swagger.js    # OpenAPI spec generator
│
├── middleware/        # Cross-cutting concerns
│   ├── authenticate.js    # JWT verification
│   ├── authorize.js       # Role-based access guard
│   ├── validate.js        # Joi schema middleware factory
│   ├── rateLimiter.js     # express-rate-limit config
│   └── errorHandler.js    # Global error handler
│
├── modules/           # Feature domains (each self-contained)
│   ├── auth/
│   │   ├── auth.routes.js      # Route definitions
│   │   ├── auth.controller.js  # HTTP layer (thin)
│   │   ├── auth.service.js     # Business logic
│   │   └── auth.validation.js  # Joi schemas
│   ├── users/
│   │   ├── user.routes.js
│   │   ├── user.controller.js
│   │   ├── user.service.js
│   │   └── user.validation.js
│   ├── records/
│   │   ├── record.routes.js
│   │   ├── record.controller.js
│   │   ├── record.service.js
│   │   └── record.validation.js
│   └── dashboard/
│       ├── dashboard.routes.js
│       ├── dashboard.controller.js
│       └── dashboard.service.js
│
└── utils/
    ├── ApiError.js     # Custom error class
    ├── ApiResponse.js  # Standardised JSON wrapper
    └── catchAsync.js   # Async error propagation helper
```

**Key layering principle:** Controllers only call services and send responses. Services own all business logic. This makes services fully unit-testable without any HTTP context.

---

### Criterion 4 — Code Quality: Patterns Used

**`catchAsync` wrapper** — eliminates repetitive `try/catch` in every controller:
```js
// Without catchAsync — every controller needs 5 extra lines
const getUser = async (req, res, next) => {
  try { ... } catch (err) { next(err); }
};

// With catchAsync — controllers stay clean
const getUser = catchAsync(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  new ApiResponse(200, 'User retrieved', user).send(res);
});
```

**`ApiResponse` / `ApiError` classes** — all responses share the same shape, making frontend integration predictable:
```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": { ... },
  "timestamp": "2025-04-02T07:18:31.587Z"
}
```

**Fail-fast server startup** — the database connection is verified *before* the HTTP server binds to a port. If the DB is unavailable, the process exits immediately with a clear log message rather than accepting requests that will all fail.

---

## Database & Data Modeling

### Criterion 5 — Database Design

**Schema design choices:**

```prisma
model User {
  id        String   @id @default(uuid())   // UUIDs (not sequential int IDs — avoids enumeration attacks)
  email     String   @unique
  password  String                           // bcrypt hash, never plain text
  role      Role     @default(VIEWER)        // Least-privilege default
  isActive  Boolean  @default(true)          // Soft disable, preserves audit history
  records   FinancialRecord[]
}

model FinancialRecord {
  id          String     @id @default(uuid())
  amount      Decimal    @db.Decimal(12, 2)  // Decimal, NOT Float — avoids floating point errors for money
  type        RecordType                      // Enum-enforced: INCOME | EXPENSE
  category    String
  date        DateTime
  description String?
  isDeleted   Boolean    @default(false)      // Soft delete — preserves data integrity

  @@index([type])        // Speeds up type-based filtering
  @@index([category])    // Speeds up category grouping
  @@index([date])        // Speeds up date-range queries
  @@index([createdById]) // Speeds up user-record joins
}
```

**Why `Decimal` not `Float` for amounts?**
Financial calculations require exact precision. `Float` types can produce rounding errors (e.g., `0.1 + 0.2 = 0.30000000000000004`). PostgreSQL's `DECIMAL(12,2)` stores money exactly.

**Why UUIDs instead of auto-increment IDs?**
Sequential integer IDs reveal record counts and are trivially enumerable. UUIDs are opaque and safe to expose in URLs.

**Why soft deletes (`isDeleted`)?**
Hard-deleting financial records could break audit trails and referential integrity. Soft deletes preserve history while filtering deleted records from normal queries.

---

## API Reference

### Auth (`/api/auth`)

| Method | Endpoint           | Access    | Description                        |
|--------|--------------------|-----------|------------------------------------|
| POST   | `/register`        | Public    | Create account, get JWT            |
| POST   | `/login`           | Public    | Login, get JWT                     |
| GET    | `/me`              | Any auth  | Get current user profile           |

### Users (`/api/users`)

| Method | Endpoint           | Access    | Description                        |
|--------|--------------------|-----------|------------------------------------|
| GET    | `/`                | Admin     | List users (paginated, filterable) |
| GET    | `/:id`             | Admin     | Get single user + record count     |
| PATCH  | `/:id`             | Admin     | Update name / role / status        |
| DELETE | `/:id`             | Admin     | Soft deactivate user               |

**Query params for `GET /`:** `page`, `limit`, `role`, `isActive`, `search`

### Records (`/api/records`)

| Method | Endpoint           | Access          | Description                        |
|--------|--------------------|-----------------|------------------------------------|
| GET    | `/`                | Any auth        | List records (paginated)           |
| GET    | `/:id`             | Any auth        | Get single record                  |
| POST   | `/`                | Admin only      | Create record                      |
| PATCH  | `/:id`             | Admin only      | Update record                      |
| DELETE | `/:id`             | Admin only      | Soft delete record                 |

**Query params for `GET /`:** `page`, `limit`, `type`, `category`, `startDate`, `endDate`, `search`, `sortBy`, `sortOrder`

### Dashboard (`/api/dashboard`)

| Method | Endpoint                | Access           | Description                        |
|--------|-------------------------|------------------|------------------------------------|
| GET    | `/summary`              | Analyst + Admin  | Income, expense, net, totals       |
| GET    | `/category-breakdown`   | Analyst + Admin  | Totals grouped by category + type  |
| GET    | `/trends`               | Analyst + Admin  | Monthly income/expense (12 months) |
| GET    | `/recent-activity`      | Analyst + Admin  | Latest N transactions              |

### Health Check

| Method | Endpoint  | Access  | Description           |
|--------|-----------|---------|-----------------------|
| GET    | `/health` | Public  | Server + env status   |

---

## Access Control (RBAC)

### Criterion 2 — Logical Thinking: Three-tier permission model

```
VIEWER   → Can read financial records only
ANALYST  → Can read records + access all dashboard analytics
ADMIN    → Full access: CRUD on records, user management, analytics
```

**Implementation — reusable middleware chain:**
```js
// Route-level enforcement
router.use(authenticate);              // Verifies JWT, attaches req.user
router.use(authorize('ANALYST', 'ADMIN')); // Checks role

// Per-route enforcement (mixed access)
router.get('/', recordController.getRecords);         // All authenticated
router.post('/', authorize('ADMIN'), ...);             // Admin only
```

**Self-protection guards** (prevents accidental lockout):
- An admin cannot change their own role
- An admin cannot deactivate their own account
- An admin cannot delete themselves

**Least-privilege defaults:**
- New users are always assigned the `VIEWER` role
- Dashboard analytics require at minimum `ANALYST`

---

## Validation & Error Handling

### Criterion 6 — Reliability

**Three-layer validation strategy:**

1. **Joi schema validation** (before the request reaches the controller):
   - Required fields, data types, enum values, string length
   - Date format validation (ISO 8601)
   - UUID format validation for route params
   - Returns structured `400 Bad Request` with field-level messages

2. **Business logic validation** (in the service layer):
   - Duplicate email check on registration → `409 Conflict`
   - User not found → `404 Not Found`
   - Wrong password → `401 Unauthorized`
   - Self-role-change attempt → `400 Bad Request`
   - Double-delete attempt → `400 Bad Request`

3. **Global error handler** (catches everything):
   - Prisma unique constraint violations → `409 Conflict`
   - Prisma record-not-found → `404 Not Found`
   - JWT malformed/expired → `401 Unauthorized`
   - JSON parse errors → `400 Bad Request`
   - Unhandled errors → `500 Internal Server Error` (with stack in dev mode)

**Consistent error response shape:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": ["Amount must be a positive number", "Date is required"],
  "path": "/api/records",
  "method": "POST"
}
```

---

## Security

- **Password hashing** — bcrypt with auto-generated salt (cost factor configurable via env)
- **JWT tokens** — signed with `HS256`, configurable expiry (default `7d`)
- **Rate limiting** — auth endpoints (`/login`, `/register`) are rate-limited to prevent brute-force. Successful requests are excluded from the counter.
- **Helmet** — sets 11 security-related HTTP headers (XSS protection, HSTS, no-sniff, etc.)
- **CORS** — configured to allow only the known frontend origin
- **No password in responses** — the `password` field is never included in any API response
- **UUIDs** — opaque identifiers prevent enumeration attacks

---

## Testing

```bash
npm test
```

Unit tests use **Jest** with mocked database and bcrypt dependencies, isolating service logic from infrastructure:

```
Test Suites: 1 passed
Tests:       4 passed (Auth Service)
  ✓ throws error if user not found
  ✓ throws error if user is deactivated
  ✓ throws error if password does not match
  ✓ returns user and token on successful login
```

**Integration testing** — a `debug.js` verification script validates all 6 phases end-to-end against the live server (43 checks across auth, users, records, dashboard, and enhancements).

---

## Assumptions & Tradeoffs

### Criterion 7 — Assumptions Made

| Area | Decision | Rationale |
|------|----------|-----------|
| **Auth** | JWT stored client-side (no refresh tokens) | Sufficient for a dashboard context; refresh token flow adds complexity without clear benefit here |
| **Deletes** | Soft delete only (`isDeleted = true`) | Financial data must never be permanently erased for audit compliance |
| **Role model** | Three fixed roles, not ABAC | Simple, clear, and sufficient for this use case; ABAC would add unnecessary complexity |
| **Password change** | No endpoint provided | Out of scope for this assessment; hook is clearly defined and extensible |
| **Pagination** | Cursor-based not used | Offset/limit pagination is simpler and sufficient for expected record volumes; cursor-based would be preferred at millions of rows |
| **Analytics** | Computed at query time, no caching | Results are always fresh; Redis caching could be added as a performance optimisation at scale |
| **DB port** | Runs on `5433` by default | Configured via `.env` — avoids conflict with system PostgreSQL on the default `5432` |

### Criterion 8 — Additional Thoughtfulness

Beyond the core requirements, the following were added deliberately:

- **Swagger / OpenAPI documentation** at `/api-docs` — evaluators can explore and test every endpoint interactively without Postman
- **Structured JSON logging** (Winston) — logs are formatted for machine parsing in production and human reading in development
- **Morgan HTTP logging** — piped through Winston so every request is traceable in a single log stream
- **`catchAsync` utility** — eliminates noise and enforces consistent error propagation without boilerplate
- **Parallel DB queries** — `Promise.all()` used in list endpoints to run `count` and `findMany` simultaneously, halving query time
- **Environment validation** — the app logs a warning if critical env variables are missing at startup rather than silently using undefined values
- **Fail-fast initialization** — DB connectivity verified before HTTP server starts
- **React frontend** — a professional dark-mode dashboard UI (Vite + React + Recharts) is included in `../frontend/` to visually demonstrate the API

---

## Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| Node.js | v18+ | Runtime |
| Express | v5 | HTTP framework |
| PostgreSQL | v14+ | Database |
| Prisma | v5 | ORM + Migrations |
| JWT (`jsonwebtoken`) | v9 | Authentication tokens |
| bcryptjs | v2 | Password hashing |
| Joi | v17 | Request validation |
| Winston | v3 | Structured logging |
| Morgan | v1 | HTTP request logging |
| Helmet | v8 | Security headers |
| express-rate-limit | v7 | Brute-force protection |
| swagger-jsdoc | v6 | OpenAPI spec generation |
| swagger-ui-express | v5 | Interactive docs UI |
| Jest | v29 | Unit testing |
