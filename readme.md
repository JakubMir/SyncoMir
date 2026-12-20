# SyncoMir (HomeSync)

Full-stack household and workspace management application for shared shopping lists, tasks, recipes, and meal plans with real-time SSE updates.

## Tech Stack

- **Backend:** Java 21, Spring Boot 3.5, Spring Security (JWT + Google OAuth2), PostgreSQL 16, Liquibase, Gradle 9.3
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, TanStack Query v5, Zustand

## Prerequisites

- Docker & Docker Compose (for containerized run and backend Testcontainers integration tests)
- For local development without Docker: Java 21, Node.js 20+, PostgreSQL 16

## Environment Setup

Copy `.env.example` to `.env` in the repository root and fill in your credentials (at minimum `JWT_SECRET`, `GOOGLE_CLIENT_ID`, and SMTP values):

```sh
cp .env.example .env
```

For frontend Google Sign-In, also configure `frontend/.env` (see Vite `VITE_GOOGLE_CLIENT_ID` and `VITE_API_URL`, which defaults to `http://localhost:8090`).

## Running with Docker Compose

```sh
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8090`
- PostgreSQL: `localhost:5433`

## Local Development

### Backend

Start PostgreSQL (e.g. `docker compose up homesync-db -d`), then run the Spring Boot app from `backend/`:

```sh
cd backend
./gradlew bootRun --args='--spring.profiles.active=dev'
```

The `dev` profile enables formatted SQL logging (`application-dev.properties`). Without it, SQL trace logging stays disabled by default.

### Frontend

```sh
cd frontend
npm install
npm run dev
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
npm run build
npm run lint
```
