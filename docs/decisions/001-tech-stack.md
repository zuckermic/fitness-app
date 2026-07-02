# ADR 001: Technology Stack

- **Date:** 2025-07-02
- **Status:** Accepted
- **Deciders:** FounderOS Core Team

---

## Context

FounderOS is being built from scratch as a multi-tenant SaaS platform for founders to manage contacts, deals, documents, and communications in one place. We need a technology stack that maximizes developer velocity in the early stages while remaining scalable as the product and team grow. The stack must support server-side rendering for performance and SEO, type-safe database access, authentication out of the box, payment processing, transactional email, AI-powered features, file storage, and background job processing.

---

## Decision

We will use the following stack:

**Next.js 15 (App Router) + Prisma + Supabase Postgres + Auth.js + Stripe + Resend + Anthropic + S3 + BullMQ**

---

## Rationale

### Next.js 15 — App Router

Next.js 15 with the App Router provides a unified full-stack framework where API routes, server components, and client components coexist in a single project. The App Router's server-first model reduces client-side JavaScript, improves Core Web Vitals, and enables fine-grained caching at the component level. Choosing a single framework over a separate frontend/backend split eliminates cross-service coordination overhead during the early product phase.

### Prisma

Prisma provides a type-safe query builder and schema-as-code workflow that generates TypeScript types from the database schema automatically. This eliminates an entire class of runtime type errors that arise from raw SQL or weakly typed ORMs. Prisma Migrate makes schema evolution auditable and reproducible across environments without manual SQL scripts.

### Supabase Postgres

Supabase provides a managed Postgres instance with a sensible free tier, real-time subscriptions, and a built-in admin UI for quick data inspection during development. Postgres is the most feature-complete open-source relational database, offering JSON columns, full-text search, and Row Level Security (RLS) natively. Supabase's compatibility with standard Postgres tooling means we are never locked into a proprietary query interface.

### Auth.js (formerly NextAuth)

Auth.js is the de facto authentication library for Next.js and handles OAuth providers, JWT sessions, and database-backed sessions with minimal configuration. It integrates directly with the App Router's server components and middleware, making route protection straightforward. Avoiding a third-party auth service (e.g., Clerk, Auth0) keeps PII on our own infrastructure and reduces per-seat costs at scale.

### Stripe

Stripe is the industry standard for SaaS billing and supports subscriptions, usage-based pricing, metered billing, and the Stripe Customer Portal out of the box. Its well-documented webhooks and idempotency guarantees make it reliable for handling payment lifecycle events. Stripe's strong ecosystem (Tax, Radar, Billing) means we can expand monetization capabilities without switching providers.

### Resend

Resend provides a developer-first transactional email API with React Email templates, making it trivial to build and version-control HTML emails alongside application code. Its generous free tier covers early-stage volume, and deliverability is handled by Resend's infrastructure rather than requiring us to configure SPF/DKIM/DMARC ourselves. The API is simple and type-safe, consistent with the rest of the stack.

### Anthropic (Claude API)

Anthropic's Claude models offer strong instruction-following and long-context capabilities that are well-suited for FounderOS use cases such as email drafting, contact summarization, and deal analysis. Claude's API supports tool use and structured output, enabling reliable JSON extraction from unstructured text and multi-step agentic workflows. Anthropic's safety research focus aligns with our responsibility to handle sensitive founder and investor data carefully.

### S3 (AWS S3 or S3-compatible)

S3 is the universal standard for object storage and is supported by every major cloud provider as well as self-hosted alternatives (MinIO, Cloudflare R2). Storing user-uploaded documents, attachments, and exports in S3 separates mutable binary data from the relational database, keeping Postgres lean and query performance predictable. Presigned URLs allow secure, time-limited direct uploads and downloads without routing large payloads through our application servers.

### BullMQ

BullMQ (backed by Redis) provides a robust queue and job processing system for background tasks such as AI inference calls, email sending, webhook delivery retries, and scheduled data syncs. It offers job priorities, rate limiting, retries with backoff, and a UI (Bull Board) for operational visibility. Offloading long-running work to BullMQ keeps HTTP response times fast and avoids Next.js serverless function timeouts on compute-heavy tasks.

---

## Consequences

### Positive

- A TypeScript-first stack end-to-end minimizes context switching and enables shared types between frontend and backend.
- Each tool (Stripe, Resend, Anthropic, S3) is best-in-class in its category, reducing the risk of hitting capability ceilings early.
- Supabase + Prisma means schema changes are versioned and Postgres features (RLS, triggers, full-text search) remain available as the product matures.
- BullMQ decouples synchronous request handling from asynchronous workloads, enabling graceful independent scaling.

### Negative / Tradeoffs

- The stack has many moving parts (Redis for BullMQ, S3, Supabase, external APIs). Local development setup requires Docker Compose or equivalent to replicate the full environment.
- Auth.js requires more boilerplate than managed solutions like Clerk for features such as organization invitations and role management; these must be built in-house.
- BullMQ requires a persistent Redis instance, adding operational overhead compared to a managed queue service like SQS.
- Coupling to Anthropic for AI features means model changes or API deprecations require updates; abstracting the AI layer behind a thin adapter early is recommended.

### Neutral

- This stack is heavily Node.js/TypeScript centric. Adding non-Node services in the future will require careful API boundary design.
- Vendor costs (Stripe fees, Anthropic token costs, Supabase paid tiers) will need to be factored into pricing as usage scales.

## Review Trigger

Revisit if we need to serve more than 10k concurrent users, if Vercel costs exceed $2k/month, or if a compliance requirement demands schema- or DB-level isolation.
