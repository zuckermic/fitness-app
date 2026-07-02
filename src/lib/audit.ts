import { db } from '@/lib/db'

export const AUDIT_ACTIONS = {
  // Contacts
  'contact.created': 'contact.created',
  'contact.updated': 'contact.updated',
  'contact.deleted': 'contact.deleted',
  // Documents
  'document.created': 'document.created',
  'document.signed': 'document.signed',
  'document.voided': 'document.voided',
  // Users
  'user.invited': 'user.invited',
  'user.removed': 'user.removed',
  'user.role_changed': 'user.role_changed',
  // Org
  'org.plan_changed': 'org.plan_changed',
  'org.settings_updated': 'org.settings_updated',
  // API
  'api_key.created': 'api_key.created',
  'api_key.deleted': 'api_key.deleted',
  // Tracking
  'tracking_link.created': 'tracking_link.created',
  // Files
  'file.uploaded': 'file.uploaded',
  'file.deleted': 'file.deleted',
} as const

export type AuditAction = keyof typeof AUDIT_ACTIONS

interface AuditLogInput {
  orgId: string
  actorId?: string
  actorEmail?: string
  action: string
  resourceType: string
  resourceId?: string
  metadata?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
}

export async function logAudit(input: AuditLogInput): Promise<void> {
  await db.auditLog.create({
    data: {
      orgId: input.orgId,
      actorId: input.actorId,
      actorEmail: input.actorEmail,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      metadata: input.metadata ?? {},
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  })
}
