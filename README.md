# Henhouse Task — Candidate Tracker

A small internal hiring tool for managing **candidates** and their **applications**. Built as a TypeScript monorepo: Fastify + Prisma + PostgreSQL on the API, React + TanStack Query on the web app, and a shared Zod package as the single source of truth.

```
candidate-tracker/
├── apps/
│   ├── api/          # Fastify + Prisma
│   └── web/          # React + Vite
├── packages/
│   └── shared/       # Zod schemas & types
├── docker-compose.yml
└── package.json
```

## Quick start

```bash
npm install

# Option A — Docker Postgres (reviewers)
docker compose up -d
# then set apps/api/.env to:
# DATABASE_URL=postgresql://dev:dev@localhost:5432/candidate_tracker

# Option B — local PostgreSQL
# create database candidate_tracker, then copy env files:
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
# edit DATABASE_URL in apps/api/.env

npm run db:migrate
npm run db:seed

npm run dev --workspace=apps/api    # http://localhost:3001
npm run dev --workspace=apps/web    # http://localhost:5173

npm test
```

Typecheck: `npm run lint`.

## Extra fields

| Field | Entity | Why |
| --- | --- | --- |
| `preferred_contact` | Candidate | Lets recruiters pick email / phone / LinkedIn for outreach. |
| `priority` | Application | A lightweight triage signal on busy pipelines. |

## Architecture

- **Shared Zod** (`packages/shared`) owns request/response shapes. Fastify infers route types; the web app reuses the same types for forms and API payloads.
- **One error handler** — routes throw `AppError`; Fastify `setErrorHandler` maps Zod, Prisma unique conflicts (`P2002` → 409), and unexpected errors.
- **Soft delete** on candidates (`deleted_at`). Every list, search, and detail query filters it out.
- **Cross-entity search** on applications is a single Prisma query with a relation filter (SQL `JOIN`), not a JS merge of two result sets. Search is parameterised.
- **Dashboard metrics** come from dedicated aggregation queries — the UI never dumps full lists to compute totals.
- **Debounced search** (~350ms) on both list pages; filters travel as query params.

## Tests

API tests use Fastify `inject()` against a **separate** database (`candidate_tracker_test` by default) so they do not wipe seed data. Shared schema tests live in `packages/shared`.

## What I would do with more time

- Optimistic status updates and cursor pagination
- A kanban board of applications by status
- React Testing Library coverage for forms and empty/error states
- A Dockerfile for the API and a CI workflow
- Auth / RBAC (out of scope for this brief)

## Notes

- UI branding: **Henhouse Task**, with light/dark themes (persisted in localStorage).
- TypeScript is `strict` with no `any` in application code.
- If you already run Postgres on port 5432, skip Docker and point `DATABASE_URL` at that instance.
