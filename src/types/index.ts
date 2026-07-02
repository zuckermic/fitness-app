import type {
  Organization,
  User,
  Contact,
  Company,
  ContactCompany,
  Document,
  Event,
  Activity,
  TrackingLink,
  TrackingEvent,
  OrgMember,
  AuditLog,
  Notification,
  Plan,
  OrgMemberRole,
  DocumentType,
  DocumentStatus,
  EventType,
  ActivityType,
  EntityType,
  TrackingEventType,
  TrackingLinkType,
} from '@prisma/client'

// Re-export Prisma types
export type {
  Organization,
  User,
  Contact,
  Company,
  ContactCompany,
  Document,
  Event,
  Activity,
  TrackingLink,
  TrackingEvent,
  OrgMember,
  AuditLog,
  Notification,
  // Enums
  Plan,
  OrgMemberRole,
  DocumentType,
  DocumentStatus,
  EventType,
  ActivityType,
  EntityType,
  TrackingEventType,
  TrackingLinkType,
}

// ─── Extended Types ───────────────────────────────────────────────────────────

/** Contact with all associated company relationships eagerly loaded */
export type ContactWithCompany = Contact & {
  companies: (ContactCompany & { company: Company })[]
}

export type EventWithAttendees = Event & {
  contacts: Contact[]
}

/** Lightweight user shape stored in the Auth.js session token */
export interface SessionUser {
  id: string
  email: string
  name: string | null
  image: string | null
  orgId: string
}

/** Standard API response envelope */
export interface ApiResponse<T = unknown> {
  data?: T
  error?: string
  message?: string
}

/** Paginated list response envelope */
export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  totalPages: number
  limit: number
}

export interface NavItem {
  href: string
  label: string
  iconName: string
}

export interface NavSection {
  label: string
  items: NavItem[]
}
