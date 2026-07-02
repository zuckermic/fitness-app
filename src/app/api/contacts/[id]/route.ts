import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { logAudit } from '@/lib/audit'
import { z } from 'zod'

const updateContactSchema = z.object({
  firstName: z.string().min(1, 'First name is required').optional(),
  lastName: z.string().min(1, 'Last name is required').optional(),
  email: z.string().email('Invalid email').optional().nullable().or(z.literal('')),
  phone: z.string().optional().nullable(),
  title: z.string().optional().nullable(),
  linkedinUrl: z.string().url('Invalid LinkedIn URL').optional().nullable().or(z.literal('')),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional().nullable(),
})

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = (session.user as Record<string, unknown>).orgId as string
  const { id } = await params

  const contact = await db.contact.findFirst({
    where: { id, orgId, deletedAt: null },
    include: { companies: { include: { company: true } } },
  })

  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const activities = await db.activity.findMany({
    where: { orgId, entityType: 'CONTACT', entityId: id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return NextResponse.json({ data: { ...contact, activities } })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = (session.user as Record<string, unknown>).orgId as string
  const { id } = await params

  // Verify the contact belongs to this org before updating
  const existing = await db.contact.findFirst({ where: { id, orgId, deletedAt: null } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  try {
    const body = await req.json()
    const data = updateContactSchema.parse(body)

    // Normalise empty strings to null for nullable URL/email fields
    const payload = {
      ...data,
      ...(data.email !== undefined && { email: data.email || null }),
      ...(data.linkedinUrl !== undefined && { linkedinUrl: data.linkedinUrl || null }),
    }

    const updated = await db.contact.update({
      where: { id },
      data: payload,
      include: { companies: { include: { company: true } } },
    })

    await logAudit({
      orgId,
      actorId: session.user.id,
      actorEmail: session.user.email ?? undefined,
      action: 'contact.updated',
      resourceType: 'Contact',
      resourceId: id,
      metadata: { fields: Object.keys(data) },
    })

    return NextResponse.json({ data: updated })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: e.issues }, { status: 400 })
    }
    console.error('[contacts/:id PATCH]', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = (session.user as Record<string, unknown>).orgId as string
  const { id } = await params

  // Verify ownership before any mutation
  const existing = await db.contact.findFirst({ where: { id, orgId } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { searchParams } = new URL(req.url)
  const hardDelete = searchParams.get('hard') === 'true'

  if (hardDelete) {
    await db.contact.delete({ where: { id } })
  } else {
    await db.contact.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
  }

  await logAudit({
    orgId,
    actorId: session.user.id,
    actorEmail: session.user.email ?? undefined,
    action: 'contact.deleted',
    resourceType: 'Contact',
    resourceId: id,
    metadata: { hard: hardDelete },
  })

  return NextResponse.json({ data: { id, deleted: true, hard: hardDelete } })
}
