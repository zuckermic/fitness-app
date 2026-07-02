# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2025-07-02

### Phase 0 — Platform Foundation

**Added**

- Next.js 15 App Router project scaffold
- Multi-tenant data model (Org, User, Contact, Company, Document, Event, Activity, TrackingLink)
- Auth.js with Google OAuth and magic link (Resend)
- Stripe Billing integration (Free/Pro/Scale tiers) with entitlements map
- Anthropic AI service layer with prompt registry
- S3 file storage service with CloudFront CDN
- First-party tracking service (links, pixels, per-page analytics)
- BullMQ + Redis job queue infrastructure
- Resend transactional email service
- Audit logging system
- Dashboard shell with sidebar navigation (19 modules mapped)
- Contacts management module (list, detail, timeline)
- Settings page (profile, org, team, billing, API keys)
- Database seed with demo data
- ADR documentation
