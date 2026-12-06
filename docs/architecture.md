# Architecture and data decisions

```mermaid
flowchart LR
  Browser[React + TypeScript + Vite] -->|SameSite HttpOnly session cookie| API[Express REST API]
  API --> Auth[JWT authentication + role middleware]
  API --> DB[(SQLite via Prisma)]
  API --> Upload[Bounded in-memory text upload]
  Upload --> Chunks[DocumentChunk rows with section metadata]
  API --> Agent[OpenAI-compatible tool loop]
  Agent --> Tools[Allow-listed validated server tools]
  Tools --> DB
  Agent --> Review[PendingAction]
  Review -->|Explicit approve/reject| API
  API --> Audit[AuditLog + CandidateActivity]
```

## Decisions

- **SQLite and Prisma:** easy local setup and a reproducible demo. SQLite is suitable for a single-user or small-team local evaluation, not a multi-instance hosted service.
- **JWT cookie:** the signed token is HttpOnly, SameSite=Lax and becomes Secure in production mode. The API reloads the user's role from the database for each request, so role changes take effect on the next request.
- **Request origin checks:** state-changing requests with an Origin header must match `WEB_ORIGIN`; requests marked as cross-site by Fetch Metadata are rejected. Production startup refuses the local fallback secret.
- **Roles:** authorization lives in Express middleware and action handlers. UI visibility is a convenience only.
- **Agent tools:** the model receives a small function allow-list. Each argument object is parsed with a strict Zod schema. Tool code owns all database access. Policy text is presented as untrusted evidence. The model cannot approve a proposal.
- **Approval concurrency:** proposals record the prior field value and expire after 30 minutes. Approval rechecks the current value and only updates a still-pending proposal inside a transaction.
- **Document retrieval:** short text chunks keep their uploaded filename and section label. SQLite keyword matching is enough for the small demo corpus; it is not semantic search.
- **CSV import:** upload preview computes normalization and duplicate warnings, then a separate confirmation request commits rows in a transaction. Candidate emails have a database unique constraint as a final duplicate guard.
- **Privacy:** seeded names and `.example.test` emails are fictional. Uploaded files are held in memory, not persisted to a public filesystem.

## Known boundaries

The demo extracts PDF page text, DOCX heading sections, and TXT/CSV text. Candidate listing is limited to the newest 200 active records; the interface paginates and filters that returned set. Browser end-to-end coverage is not included. The AI adapter uses chat completions with function tools; validate the chosen model's tool-call support before configuring a provider. Add HTTPS, backups, persistent document storage, stricter operational controls, and privacy review before hosting real candidate data.
