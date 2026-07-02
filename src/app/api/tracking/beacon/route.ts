import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { TrackingEventType } from '@prisma/client'
import { z } from 'zod'

const beaconSchema = z.object({
  linkId: z.string(),
  sessionId: z.string(),
  eventType: z.nativeEnum(TrackingEventType),
  pageNumber: z.number().optional(),
  durationSeconds: z.number().optional(),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const data = beaconSchema.parse(body)

    await db.trackingEvent.create({
      data: {
        linkId: data.linkId,
        sessionId: data.sessionId,
        eventType: data.eventType,
        pageNumber: data.pageNumber,
        durationSeconds: data.durationSeconds,
        userAgent: req.headers.get('user-agent') ?? undefined,
      },
    })

    return new NextResponse(null, { status: 200 })
  } catch {
    return new NextResponse(null, { status: 400 })
  }
}
