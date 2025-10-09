# TurboVets – Full‑Stack Coding Challenge

A secure, multi‑tenant task management system built with **NestJS + TypeORM** (API) and **Angular (standalone) + Nx** (Dashboard).  
It includes RBAC (Owner/Admin/Viewer), JWT auth with refresh, audited CRUD, server‑side pagination/sorting/filtering, Swagger docs, and Jest tests.

> **Secrets hygiene:** No real secrets are committed. Use the provided `.env.example` files to create your local `.env`. See **Environment** and **Security & Secrets** below.

---

## Table of Contents

- [Monorepo Layout](#monorepo-layout)
- [Quick Start](#quick-start)
- [Environment](#environment)
- [Security & Secrets](#security--secrets)
- [Database](#database)
- [Seeding & Default Logins](#seeding--default-logins)
- [Run](#run)
- [Swagger (OpenAPI)](#swagger-openapi)
- [RBAC & Security](#rbac--security)
- [API Reference](#api-reference)
  - [Health](#health)
  - [Auth](#auth)
  - [Organizations](#organizations)
  - [Users](#users)
  - [Tasks](#tasks)
  - [Audit Log](#audit-log)
- [Frontend (Dashboard)](#frontend-dashboard)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Notes & Decisions](#notes--decisions)
- [License](#license)

---

## Monorepo Layout

```
apps/
  api/                # NestJS API
    src/
      app/            # AppModule & health controller
      auth/           # Login, refresh, JWT strategy/guard
      audit/          # SQLite-backed audit logging + controller
      common/         # DTOs, decorators
      orgs/           # Organization entity + service + controller
      rbac/           # Roles decorator + guard + org scope util
      seed/           # Seed module/service (orgs, users, sample tasks)
      tasks/          # Task entity + service + controller
      users/          # User entity + service + controller (Add User)
    test/             # e2e tests (supertest)
  dashboard/          # Angular app (standalone components)
    src/
      app/
        pages/
          login/
          tasks/      # Board with org filter + sort + drag-drop
          users/new/  # Add User (Admin/Owner only)
          audit-logs/ # Audit log page
        services/     # auth/task/org/user services, ThemeService
        stores/       # TaskStore (signals) with server-side filters
        guards/       # Auth guard etc.
    jest.config.ts
libs/
  data/               # Shared types (e.g., TaskDTO), auth role types
```

---

## Quick Start

```bash
# 1) Install deps
pnpm install

# 2) Start API (dev)
pnpm nx serve api

# 3) Start Dashboard (dev)
pnpm nx serve dashboard
```

Open **Dashboard** at http://localhost:4200  
Open **Swagger** at http://localhost:3333/api/docs  
API base path is **`/api`**.

---

## Environment

The API reads environment variables via `@nestjs/config` and validates them at boot.

### apps/api/.env.example
```env
# --- API runtime ---
NODE_ENV=development
PORT=3333

# --- Auth ---
# Generate a strong secret:
# node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=change-me

# Token lifetimes (optional)
ACCESS_TOKEN_TTL=900s       # 15m
REFRESH_TOKEN_TTL=7d

# --- DB ---
# For local dev with SQLite (default)
DB_TYPE=sqlite
DB_PATH=apps/api/var/dev.sqlite

# If using Postgres instead, set:
# DB_TYPE=postgres
# DATABASE_URL=postgres://user:pass@localhost:5432/securetasks

# --- CORS / Swagger (optional) ---
CORS_ORIGIN=http://localhost:4200
SWAGGER_ENABLED=true
```

### apps/dashboard/.env.example (optional)
```env
# Base URL your frontend calls
API_BASE=http://localhost:3333/api
```

Create real envs locally (not committed):
```bash
cp apps/api/.env.example apps/api/.env
# (optional for FE)
cp apps/dashboard/.env.example apps/dashboard/.env
```

---

## Security & Secrets

- `.env`, `**/.env`, and `apps/*/.env` are **git‑ignored**.
- If a real secret was ever committed in the past, the repo history has been rewritten (e.g., with `git filter-repo`) to remove it.
- On boot, the API rejects missing/obviously weak `JWT_SECRET` in non‑dev environments.
- **Never** commit real secrets; update `.env.example` instead.

---

## Database

- **Default:** SQLite file at `apps/api/var/dev.sqlite`
- **TypeORM:** `synchronize: true` in dev; disable for production.
- **Entities:** `User`, `Organization`, `Task`, `AuditLog` (SQLite-friendly).

---

## Seeding & Default Logins

On first API start, the `SeedModule` populates orgs, users, and sample tasks.

**Organizations**
- `ACME Corp` (root)
- `ACME Subsidiary` (child of ACME Corp)

**Users (username / password / role / org)**
- `Owner` / `Owner@123` / Owner / ACME Corp
- `Admin` / `Admin@123` / Admin / ACME Corp
- `Viewer` / `Viewer@123` / Viewer / ACME Subsidiary

> If you’ve previously run with different creds or a different DB file, delete the SQLite file to re-seed:
> ```bash
> rm -f apps/api/var/dev.sqlite
> pnpm nx serve api
> ```

---

## Run

API (NestJS):
```bash
pnpm nx serve api
# Base URL: http://localhost:3333/api
```

Dashboard (Angular):
```bash
pnpm nx serve dashboard
# URL: http://localhost:4200
```

Build production bundles:
```bash
pnpm nx build api
pnpm nx build dashboard
```

---

## Swagger (OpenAPI)

- **Docs:** http://localhost:3333/api/docs
- Includes schemas for DTOs and example responses.
- Bearer auth is configured for protected routes.
- Documented endpoints include `health`, `auth/login`, `auth/refresh`, `auth/me`, `orgs`, `users`, `tasks`, and `audit-log`.

---

## RBAC & Security

**Roles:** `Owner > Admin > Viewer`  
Enforced via custom `@Roles()` decorator and `RolesGuard` (with dominance).

**Org Scope:**
- `Owner` / `Admin`: can access their org + direct children (as implemented).
- `Viewer`: access limited to their own org.
- Utility: `computeOrgScope(userOrgId, role, orgsService)`.

**Auth:**
- JWT with `/auth/login` & `/auth/refresh` endpoints.
- `JwtAuthGuard` protects routes; `/auth/me` returns the current user.

**Audit:**
- Every task/user mutation is recorded to `audit_logs` (SQLite table).
- Admin/Owner can query `/audit-log` with filters and pagination.

---

## API Reference

### Health

`GET /api/health` → `{ ok, uptime, timestamp, version }`

---

### Auth

- `POST /api/auth/login` → `{ access_token }`
  ```json
  { "username": "Admin", "password": "Admin@123" }
  ```

- `POST /api/auth/refresh` → `{ access_token }`

- `GET /api/auth/me` → current user profile (requires `Authorization: Bearer <token>`)

**Curl Example**
```bash
BASE=http://localhost:3333/api
TOKEN=$(curl -s -X POST $BASE/auth/login -H "Content-Type: application/json"   -d '{"username":"Admin","password":"Admin@123"}' | jq -r .access_token)

curl -s $BASE/auth/me -H "Authorization: Bearer $TOKEN" | jq
```

---

### Organizations

- `GET /api/orgs` → orgs within the caller’s accessible scope.  
  Protected by `JwtAuthGuard`.

---

### Users

**Permissions**
- Admin/Owner can create users for their org/scope.
- Viewer cannot create users.

**Create**
- `POST /api/users` (Admin/Owner only)
  ```json
  { "email": "x@example.com", "name": "X", "password": "StrongPass123!", "role": "Admin", "orgId": "<uuid optional>" }
  ```
- Response `201 Created`:
  ```json
  { "id": "uuid", "email": "x@example.com", "name": "X", "role": "Admin", "createdAt": "..." }
  ```
- Errors: `400` validation, `403` insufficient role, `409` duplicate email.
- Audit: action `USER_CREATED` with actor/target metadata.

---

### Tasks

**Permissions**
- Viewer → read only
- Admin/Owner → create/update/delete in scope

**Endpoints**

- `GET /api/tasks` (paged/filter/sort)
  - Query: `orgId`, `status`, `q`, `skip`, `take`, `sortBy` (`createdAt|updatedAt|title|status|category`), `sortDir` (`ASC|DESC`)
  - Returns: `{ items, total, skip, take }`

- `POST /api/tasks` (Admin/Owner)
  ```json
  { "title": "My Task", "category": "Work", "orgId": "<uuid optional>" }
  ```

- `PUT /api/tasks/:id` (Admin/Owner)
  ```json
  { "status": "in-progress" }
  ```

- `DELETE /api/tasks/:id` (Admin/Owner)

**Curl Examples**
```bash
# List (admin)
curl -s "$BASE/tasks?take=5&sortBy=title&sortDir=ASC" -H "Authorization: Bearer $TOKEN" | jq

# Create
curl -s -X POST $BASE/tasks -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json"   -d '{"title":"Ship v1","category":"Work"}' | jq

# Update
curl -s -X PUT $BASE/tasks/<id> -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json"   -d '{"status":"done"}' | jq

# Delete
curl -s -X DELETE $BASE/tasks/<id> -H "Authorization: Bearer $TOKEN" | jq
```

---

### Audit Log

**Permissions:** Admin/Owner only.

- `GET /api/audit-log`
  - Query: `userId`, `action`, `resourceType`, `resourceId`, `from`, `to`, `q`, `skip`, `take`
  - Returns: `{ items, total, skip, take }` with most recent first.

```bash
curl -s "$BASE/audit-log?take=10" -H "Authorization: Bearer $TOKEN" | jq
```

---

## Frontend (Dashboard)

- Angular **standalone** with **signals**, **CDK Drag&Drop**, and **Tailwind**.
- Features:
  - Login / JWT storage
  - Tasks board (Todo / In progress / Done)
  - Server‑side **Org filter** and **sorting**
  - Role‑aware UI (Viewer cannot drag/drop or delete; Audit Logs link only for Admin/Owner)
  - **Dark mode** toggle via `ThemeService` (`darkMode: 'class'` in Tailwind) with sun/moon icons
  - **Add User** page (Admin/Owner) posting to `/api/users`

Run:
```bash
pnpm nx serve dashboard
# http://localhost:4200
```

---

## Testing

### API

- **Unit**
```bash
pnpm nx test api
```

- **e2e (supertest)**
```bash
pnpm nx e2e api
```
The e2e suite logs in as Admin/Viewer, checks health, tasks CRUD, audit access, and pagination/sorting/org filters.

### Dashboard

- **Unit**
```bash
pnpm nx test dashboard
```
Jest preset uses `jest-preset-angular`. `test-setup.ts` initializes the Zone test env and silences noisy logs. HTTP is provided via `provideHttpClient` in specs, and app providers stub network calls where needed.

---

## Troubleshooting

- **Login says properties should not exist**: You likely have DTO validation forbidding extra fields. Ensure request body matches DTOs (`username`, `password` only).
- **404 on `/api/...` in tests**: Confirm `app.setGlobalPrefix('api')` in both main and test bootstrap.
- **Viewer can mutate**: Verify `@Roles('Admin')` on mutation endpoints and `RolesGuard` is applied.
- **Org filter not working in UI**: The `TaskStore.setFilter` triggers a server fetch; ensure the API returns `{items,total}` shape and the store maps to lists.
- **Seeding changes not visible**: Remove the SQLite file to re-seed (see Seeding section).
- **Audit Logs 404**: The route is `/api/audit-log` (singular); ensure the FE points to the same.

---

## Notes & Decisions

- **SQLite-first** to keep setup minimal; TypeORM is configured to work with Postgres if needed.
- **Audit logs** are persisted (SQLite) with indexed fields for simple filtering.
- **RBAC dominance**: `Owner` ≥ `Admin` ≥ `Viewer` (checked in `RolesGuard`).
- **Swagger** documents all routes including `health`, `auth/me`, `orgs`, `users`, and `audit-log`.
- **Theme UX**: Header shows a sun/moon icon button and text label (Light/Dark).

---

## License

MIT (for the purposes of this challenge).

---

### Handy Script Snippets

```bash
# Fresh dev DB
rm -f apps/api/var/dev.sqlite && pnpm nx serve api

# Base
BASE=http://localhost:3333/api

# Get tokens
ADMIN=$(curl -s $BASE/auth/login -H "Content-Type: application/json"   -d '{"username":"Admin","password":"Admin@123"}' | jq -r .access_token)
VIEWER=$(curl -s $BASE/auth/login -H "Content-Type: application/json"   -d '{"username":"Viewer","password":"Viewer@123"}' | jq -r .access_token)

# Smoke checks
curl -s $BASE/health | jq
curl -s $BASE/orgs -H "Authorization: Bearer $ADMIN" | jq
curl -s "$BASE/tasks?take=5" -H "Authorization: Bearer $VIEWER" | jq
```
