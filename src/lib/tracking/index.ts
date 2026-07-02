import { db } from '@/lib/db'
import { nanoid } from 'nanoid'
import { TrackingLinkType, TrackingEventType, ActivityType, EntityType } from '@prisma/client'

interface CreateTrackingLinkInput {
  orgId: string
  destinationUrl: string
  documentId?: string
  type?: TrackingLinkType
  recipientEmail?: string
  recipientName?: string
  expiresAt?: Date
  password?: string
  requireEmail?: boolean
  allowDownload?: boolean
  createdById?: string
}

export async function createTrackingLink(input: CreateTrackingLinkInput) {
  return db.trackingLink.create({
    data: {
      ...input,
      slug: nanoid(10),
      type: input.type ?? TrackingLinkType.URL,
    },
  })
}

interface RecordTrackingEventInput {
  linkId: string
  sessionId: string
  eventType: TrackingEventType
  pageNumber?: number
  durationSeconds?: number
  userAgent?: string
  ipAddress?: string
  country?: string
}

export async function recordTrackingEvent(input: RecordTrackingEventInput): Promise<void> {
  const link = await db.trackingLink.findUnique({ where: { id: input.linkId } })
  if (!link) return

  await db.$transaction([
    db.trackingEvent.create({
      data: {
        linkId: input.linkId,
        sessionId: input.sessionId,
        eventType: input.eventType,
        pageNumber: input.pageNumber,
        durationSeconds: input.durationSeconds,
        userAgent: input.userAgent,
        country: input.country,
      },
    }),
    // Write activity for OPEN events
    ...(input.eventType === TrackingEventType.OPEN
      ? [
          db.activity.create({
            data: {
              orgId: link.orgId,
              type: ActivityType.DECK_OPENED,
              entityType: EntityType.DOCUMENT,
              entityId: link.documentId ?? link.id,
              metadata: {
                linkId: link.id,
                slug: link.slug,
                recipientEmail: link.recipientEmail,
                sessionId: input.sessionId,
              },
            },
          }),
        ]
      : []),
  ])
}

export async function getTrackingAnalytics(linkId: string) {
  const events = await db.trackingEvent.findMany({
    where: { linkId },
    orderBy: { createdAt: 'asc' },
  })

  const opens = events.filter((e) => e.eventType === TrackingEventType.OPEN)
  const uniqueSessions = new Set(events.map((e) => e.sessionId))
  const pageViews = events.filter((e) => e.eventType === TrackingEventType.PAGE_VIEW)

  // Per-page stats
  const pageStats = pageViews.reduce(
    (acc, e) => {
      const page = e.pageNumber ?? 0
      if (!acc[page]) acc[page] = { views: 0, totalTime: 0 }
      acc[page].views++
      acc[page].totalTime += e.durationSeconds ?? 0
      return acc
    },
    {} as Record<number, { views: number; totalTime: number }>
  )

  const totalDuration = events.reduce((sum, e) => sum + (e.durationSeconds ?? 0), 0)

  return {
    totalOpens: opens.length,
    uniqueOpens: uniqueSessions.size,
    avgTimeSeconds: opens.length > 0 ? totalDuration / opens.length : 0,
    pageViews: Object.entries(pageStats).map(([page, stats]) => ({
      page: Number(page),
      views: stats.views,
      avgTime: stats.views > 0 ? stats.totalTime / stats.views : 0,
    })),
  }
}
