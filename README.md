# HireFlow AI

A lightweight recruitment workspace with real SQLite persistence, role-aware access, candidate and job management, a CSV preview/import flow, searchable policy text, grounded assistant responses, human-approved changes, and audit history.

> All seeded people, accounts, and policy content are fictional. This repository began as an empty workspace and is being built for the Defitex developer internship assignment.

> Development note: AI assistance was used during implementation. The repository owner should review the code and be prepared to explain its design and behavior.

## Run locally

Prerequisites: Node.js 20+, npm.

1. `npm install`
2. `Copy-Item .env.example .env` (PowerShell) and set a long random `JWT_SECRET`.
3. `npm run db:generate`
4. `npm run db:migrate -- --name init`
5. `npm run db:seed`
6. `npm run dev`

Open http://localhost:5173. The API listens on http://localhost:3001. SQLite uses `prisma/dev.db`.

## Demo accounts

| Role      | Email                   | Password     |
| --------- | ----------------------- | ------------ |
| Admin     | admin@hireflow.demo     | admin123     |
| Recruiter | recruiter@hireflow.demo | recruiter123 |
| Viewer    | viewer@hireflow.demo    | viewer123    |

Change these before any public deployment.

## AI configuration

Set `AI_API_KEY`, `AI_BASE_URL` (OpenAI-compatible chat completions endpoint), and `AI_MODEL` on the server. Without a key the assistant still runs a deterministic live database and document retrieval path; the UI identifies source records and policy sections. When configured, the assistant uses an OpenAI-compatible chat completions endpoint with a bounded function-calling loop. Tools validate strict schemas and search live candidates, uploaded policy chunks, and open jobs; a stage proposal tool creates a pending action that still needs human approval. No credentials are shipped to the browser, and the no-key retrieval path still works.

## Features

- HttpOnly JWT cookie login and server role checks.
- Admin job create/edit/status changes/deletion; searchable and filterable paginated job cards with associated candidate links. Admin and Recruiter can create/edit/archive candidates and move stages; Viewer is read-only.
- Admin user creation and role changes, with server protections against self-demotion and removing the final Admin.
- Candidate search and filters for stage, job, and availability, with paginated results; pipeline view; fictional starter dataset.
- Assistant conversation history is stored per user and cannot be read by another account.
- CSV import with suggested and editable column mappings, preview revalidation, field cleaning, stage alias mapping, duplicate detection, downloadable error rows, explicit import confirmation, and transactional summaries.
- PDF, DOCX, TXT and CSV policy upload with bounded extraction, chunked keyword retrieval, and filename/page/heading citations.
- Assistant answers from retrieved records; staged actions expire and must be explicitly approved/rejected. API rechecks role, current record state, expiry and pending status.
- Audit records for candidates, stages, imports, proposed actions, decisions, and document deletion.

See [the architecture decisions](docs/architecture.md) and [OpenAPI reference](docs/openapi.yaml).

## Project layout

- `src/` — React screens, client behavior, and styles.
- `server/` — Express API, assistant tools, document extraction, and tests.
- `prisma/` — SQLite schema, migrations, and fictional demo seed.
- `public/sample-candidates.csv` — intentionally messy import example.
- `docs/` — architecture decisions and API reference.

## API overview

All routes except health and login require an authenticated cookie unless noted.

- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET, POST /api/users` (Admin), `PUT /api/users/:id/role` (Admin)
- `GET, POST /api/jobs`, `PUT, DELETE /api/jobs/:id`
- `GET, POST /api/candidates`, `PUT /api/candidates/:id`, `POST /api/candidates/:id/stage`, `POST /api/candidates/:id/archive`, `GET /api/candidates/:id/activity`
- `POST /api/imports/preview`, `POST /api/imports/commit`
- `GET, POST /api/documents`, `DELETE /api/documents/:id`
- `GET /api/conversations`, `POST /api/assistant`, `GET, POST /api/actions`, `POST /api/actions/:id/decision`
- `GET /api/audit` (Admin), `GET /api/dashboard`, `GET /api/pipeline`

## Screenshots

Screenshots of the running application still need to be captured and added here. The development preview runs at `http://localhost:5173` after `npm run dev`.

## Security and known limitations

Passwords are bcrypt-hashed. Sessions are signed and stored in HttpOnly cookies. Express role middleware is authoritative. State-changing requests enforce the configured origin and reject cross-site Fetch Metadata. Production startup rejects the local JWT secret. Uploads are memory bounded to 2 MB, extension/type checked, and text extraction strips NUL bytes. Candidate emails are unique. Do not expose the demo secret or demo passwords on a public service. Before production, configure HTTPS, a strong secret, stricter operational controls, persistent file storage, backups, and provider-specific privacy review.

For local development over a LAN, the API accepts HTTP origins on loopback and RFC1918 private IPv4 addresses, including Vite's auto-incremented port. Production still accepts only the exact `WEB_ORIGIN` value.

This is a focused demonstrator rather than the entire assignment checklist. Candidate listing is capped at 200 records by the API; pagination is applied to that returned set. Browser end-to-end coverage and additional failure-path API tests remain. Current tests cover CSV mapping and cleaning, allowed stage transitions, TXT/PDF/DOCX extraction, authentication, role enforcement, action approval/rejection, user management, and CSV import. Live provider calls still need a configured key and provider verification. Repository screenshots have not been captured yet.

## Commands

- `npm run dev` — frontend and API
- `npm run build` — TypeScript checks and production frontend build
- `npm run lint` — Prettier formatting check across the repository
- `npm test` — 15 Vitest tests across CSV cleaning/mapping, stage transitions, policy extraction, authentication, permissions, safe actions, user management, conversation history, and CSV import
- `npm run db:migrate` — Prisma SQLite migration
- `npm run db:seed` — fictional demo data

## Deployment outline

### Vercel

The repository includes a Vercel Express function entry at `api/[...path].ts` and SPA rewrites in `vercel.json`. Import the GitHub repository as a Vite project, use `npm run build:web` as the build command and `dist` as the output directory. Set `WEB_ORIGIN` to the deployed HTTPS origin, `JWT_SECRET` to a unique random secret, `DATABASE_URL`, and (optionally) the AI provider variables in Vercel Project Settings. `postinstall` generates the Prisma client.

**Database limitation:** the current Prisma schema uses SQLite. Vercel function storage is ephemeral, so a SQLite file created by the app is not durable across instances or deployments. The app is not ready for persistent Vercel use until the database is moved to a supported hosted database or a durable SQLite-compatible service and the Prisma adapter/migrations are configured for it. Do not use this setup with real candidate data. No hosted deployment has been run or verified. Uploaded source files are processed in memory; only extracted text and citations are stored.

For a conventional Node host, build with `npm run build` and run `node server-dist/server/index.js`; keep SQLite on a persistent disk and run a single API instance. Set `WEB_ORIGIN`, `NODE_ENV=production`, a unique `JWT_SECRET`, and the AI provider variables on the server.
