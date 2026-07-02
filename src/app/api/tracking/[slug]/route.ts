import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { nanoid } from 'nanoid'
import { recordTrackingEvent } from '@/lib/tracking'
import { TrackingEventType } from '@prisma/client'

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const link = await db.trackingLink.findUnique({ where: { slug } })

  if (!link) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  if (link.expiresAt && link.expiresAt < new Date()) {
    return NextResponse.redirect(new URL('/expired', req.url))
  }

  const sessionId = nanoid(16)

  await recordTrackingEvent({
    linkId: link.id,
    sessionId,
    eventType: TrackingEventType.OPEN,
  })

  const response = NextResponse.redirect(link.destinationUrl)
  response.cookies.set(`fo_session_${link.id}`, sessionId, {
    maxAge: 60 * 60 * 24,
    httpOnly: true,
    sameSite: 'lax',
  })
  return response
}
