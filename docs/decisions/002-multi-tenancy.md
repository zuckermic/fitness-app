# ADR 002: Multi-Tenancy Approach

- **Date:** 2025-07-02
- **Status:** Accepted
- **Deciders:** FounderOS Core Team

---

## Context

FounderOS serves multiple organizations (startups) from a single application deployment. Every piece of data — contacts, deals, documents, meetings, sequences — belongs to exactly one organization and must never be visible to another. We need a data isolation strategy that is secure, simple to operate, and does not require significant rework as the product scales.

Three standard approaches exist for multi-tenant relational databases, each with meaningful tradeoffs.

---

## Options Considered

### Option 1: Row-Level Tenancy (org_id on every table)

Every table carries an `org_id` (or `orgId`) foreign key referencing the `organizations` table. Application queries always include a `WHERE org_id = :current_org` clause. Isolation is enforced at the ORM or middleware layer.

### Option 2: Schema-Per-Tenant

Each organization gets a dedicated Postgres schema (e.g., `org_abc.contacts`). The application switches `search_path` at connection time. All tenants share one database process but have logically separate namespaces.

### Option 3: Database-Per-Tenant

Each organization gets an entirely separate Postgres database or cluster. Connection routing is handled by a proxy layer (PgBouncer, PgCat, or a bespoke connection manager).

---

## Decision

**Row-level tenancy with `org_id` on every application table.**

Every table that holds tenant-owned data includes `orgId` as a non-nullable, indexed foreign key to the `organizations` table. All queries are scoped to the authenticated session's `orgId`. A Prisma middleware layer enforces this as a global constraint so no query can accidentally omit the filter.

Postgres Row Level Security (RLS) is available as a defense-in-depth hardening step when we reach SOC 2 audit stage, without requiring application code changes.

---

## Rationale

**Simplicity.** Row-level tenancy requires no infrastructure beyond what we already have — one database, one connection pool, one migration path. Schema-per-tenant requires `search_path` switching logic and schema bootstrapping on every new org creation. Database-per-tenant requires a connection router and multiplies operational surface area by the number of customers.

**Single DB, one migration.** With row-level tenancy, a `prisma migrate deploy` updates all tenants atomically. Schema-per-tenant requires running migrations across N schemas, which becomes a reliability concern as N grows. Database-per-tenant requires coordinating migrations across N databases, often in parallel with rollout risk.

**Prisma compatibility.** Prisma does not natively support `search_path` switching required for schema-per-tenant. Adding that capability requires a custom driver adapter or raw connection management, negating much of Prisma's value. Row-level tenancy works with Prisma's standard query API.

**Auditability.** The presence of `orgId` on every row is verifiable with a simple schema inspection script. A missing foreign key is a CI-catchable gap. Cross-tenant data leakage from a missing filter is detectable in integration tests. Neither schema-per-tenant nor database-per-tenant provides better auditability at this stage.

**Path to RLS.** When we pursue SOC 2 Type II, we can enable Postgres RLS on each table (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) and define policies that enforce `org_id = current_setting('app.current_org_id')`. This adds a database-enforced second layer of isolation without changing any application query logic.

---

## Consequences

### Positive

- Zero additional operational complexity — no schema routing, no connection multiplexing.
- Full-text search, aggregations, and cross-entity joins work normally inside a single schema.
- Analytics and reporting queries are standard SQL joins; no cross-schema or cross-database federation needed.
- New organization onboarding is a single `INSERT INTO organizations` — no provisioning side effects.
- Prisma Migrate handles all tenants in one pass.

### Negative / Tradeoffs

- A bug that omits the `orgId` filter can expose cross-tenant data. This is the primary risk of row-level tenancy and must be mitigated at multiple layers (see below).
- Large single-tenant enterprise customers who contractually require dedicated infrastructure cannot be trivially isolated. If this becomes a sales requirement, we would need to extract their data into a separate database, which is a non-trivial migration.
- A noisy-neighbor query from one large org can affect query latency for others. Connection pooling (PgBouncer), read replicas for analytics, and query timeouts mitigate this.
- All tenant data is co-mingled in the same physical storage. Regulatory regimes that require physical data residency per customer (e.g., some EU enterprise contracts) are not satisfied by this approach alone.

---

## Mitigation Plan

1. **Prisma middleware** — A global Prisma query middleware injects `where: { orgId: session.orgId }` on every `findMany`, `findFirst`, and `update` call. It throws if `orgId` is absent from session context at query time.
2. **Integration tests** — The test suite includes a cross-tenant isolation fixture: two orgs are seeded, and every read endpoint is asserted to return only the requesting org's data.
3. **Audit logging** — Every data access event is logged with `org_id`, `user_id`, resource type, and timestamp. Anomalous cross-tenant patterns trigger alerts.
4. **RLS (future)** — Postgres Row Level Security policies will be added before SOC 2 Type II audit as a second enforcement layer independent of application code.
5. **Static analysis** — A custom ESLint rule flags any Prisma query that touches a tenanted model without including `orgId` in the `where` clause.
