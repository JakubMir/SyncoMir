# SyncoMir (HomeSync)

Full-stack household and shared workspace management application for collaborative shopping lists, tasks, recipes, and weekly meal plans with real-time Server-Sent Events (SSE) synchronization.

## Tech Stack

- **Backend:** Java 21, Spring Boot 3.5, Spring Security, PostgreSQL 16, Liquibase, Bucket4j, Spring Boot Actuator, Gradle 9.3
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, TanStack Query v5, Zustand
- **Edge & Infrastructure:** Docker Compose, Caddy 2 (auto Let's Encrypt HTTPS + HTTP/3 + SSE streaming), automated `pg_dump` backups, GitHub Actions CI

## Security & Architecture Highlights

- **Same-origin `HttpOnly` refresh cookies + in-memory access tokens:** Refresh tokens are stored SHA-256 hashed in PostgreSQL and rotated via `HttpOnly; Secure; SameSite=Lax` cookies; short-lived JWT access tokens live strictly in memory (never in `localStorage`), with `X-Requested-With` CSRF protection on cookie-authenticated endpoints.
- **Per-IP rate limiting:** Bucket4j token-bucket filter protecting auth endpoints (`/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/google`, `/auth/refresh`) with `429 Too Many Requests` and `Retry-After`.
- **Workspace access control & real-time sync:** Workspace-scoped repositories and `WorkspaceAccessGuard` enforce membership/ownership checks; domain changes broadcast via polymorphic `WorkspaceSseEvent` listeners after transaction commit.

## Prerequisites

- Docker & Docker Compose (for containerized runs and backend Testcontainers integration tests)
- For local development without Docker: Java 21, Node.js 20+, PostgreSQL 16

## Local Development

### 1. Environment Setup

Copy `.env.example` to `.env` in the repository root and `frontend/.env.example` to `frontend/.env`:

```sh
cp .env.example .env
cp frontend/.env.example frontend/.env
```

### 2. Run with Docker Compose (dev stack)

```sh
docker compose up --build
```

- Frontend (Vite dev server with `/api` proxy): `http://localhost:5173`
- Backend API: `http://localhost:8090`
- PostgreSQL: `localhost:5433`

### 3. Run Locally Without Full Docker Stack

Start PostgreSQL (`docker compose up homesync-db -d`), then run backend with the `dev` profile (enables formatted SQL logging and `COOKIE_SECURE=false` for local HTTP):

```sh
cd backend
./gradlew bootRun --args='--spring.profiles.active=dev'
```

In a second terminal, start the frontend (proxies `/api/*` → `http://localhost:8090/*` so `HttpOnly` cookies stay same-origin):

```sh
cd frontend
npm install
npm run dev
```

## Production Deployment (Oracle Cloud Always Free / VPS)

The production stack in `docker-compose.prod.yml` runs on a single ARM64 or x86_64 VM behind **Caddy 2**:
- Only ports `80` and `443` are exposed publicly; PostgreSQL and Spring Boot run on an internal-only Docker network.
- Caddy automatically provisions Let's Encrypt HTTPS certificates, serves the static Vite build with SPA fallback, and reverse-proxies `/api/*` to Spring Boot with `flush_interval -1` for real-time SSE.
- `homesync-db-backup` creates compressed daily PostgreSQL backups in `./backups` (7 daily / 4 weekly / 6 monthly retention).

### Steps

1. Point a domain (e.g. a free `syncomir.duckdns.org` subdomain or your own `.cz` domain) to your VM's public IP and open TCP ports `80` and `443` plus UDP port `443` (for HTTP/3) in both the OCI Security List and the VM firewall.
2. Add `https://<DOMAIN>` to **Authorized JavaScript origins** in Google Cloud Console for your `GOOGLE_CLIENT_ID`.
3. Create `.env.prod` from the template and fill in strong secrets:

```sh
cp .env.prod.example .env.prod
# Generate a strong JWT secret:
openssl rand -base64 48
```

4. Build and start the production stack:

```sh
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

### Restoring a PostgreSQL Backup

Load `.env.prod` and restore a single backup file (for example, the latest automated dump):

```sh
set -a && source .env.prod && set +a
gunzip -c backups/last/homesync-latest.sql.gz | docker exec -i homesync-postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
```

## Running Tests & Checks

### Backend (requires Docker for Testcontainers)

```sh
cd backend
./gradlew test
```

### Frontend

```sh
cd frontend
npm run lint
npm run build
```
