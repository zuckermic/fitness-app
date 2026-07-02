import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { logAudit } from '@/lib/audit'
import { z } from 'zod'

const ALLOWED_SORT_FIELDS = ['firstName', 'lastName', 'email', 'createdAt', 'updatedAt'] as const
type SortField = (typeof ALLOWED_SORT_FIELDS)[number]

const createContactSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  title: z.string().optional(),
  linkedinUrl: z.string().url('Invalid LinkedIn URL').optional().or(z.literal('')),
  tags: z.array(z.string()).optional().default([]),
  notes: z.string().optional(),
})

export async function GET(req: Request) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = (session.user as Record<string, unknown>).orgId as string
  const { searchParams } = new URL(req.url)

  const page = Math.max(1, Number(searchParams.get('page') ?? '1'))
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') ?? '50')))
  const search = (searchParams.get('search') ?? '').trim()
  const sortByRaw = searchParams.get('sortBy') ?? 'createdAt'
  const sortBy: SortField = ALLOWED_SORT_FIELDS.includes(sortByRaw as SortField)
    ? (sortByRaw as SortField)
    : 'createdAt'
  const sortOrderRaw = (searchParams.get('sortOrder') ?? 'desc').toLowerCase()
  const sortOrder: 'asc' | 'desc' = sortOrderRaw === 'asc' ? 'asc' : 'desc'
  const skip = (page - 1) * limit

  const where = {
    orgId,
    deletedAt: null,
    ...(search && {
      OR: [
        { firstName: { contains: search, mode: 'insensitive' as const } },
        { lastName: { contains: search, mode: 'insensitive' as const } },
        { email: { contains: search, mode: 'insensitive' as const } },
      ],
    }),
  }

  const [contacts, total] = await Promise.all([
    db.contact.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: { companies: { include: { company: true } } },
    }),
    db.contact.count({ where }),
  ])

  return NextResponse.json({
    data: contacts,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    limit,
  })
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = (session.user as Record<string, unknown>).orgId as string

  try {
    const body = await req.json()
    const data = createContactSchema.parse(body)

    const contact = await db.contact.create({
      data: {
        orgId,
        ...data,
        email: data.email || null,
        linkedinUrl: data.linkedinUrl || null,
      },
      include: { companies: { include: { company: true } } },
    })

    await logAudit({
      orgId,
      actorId: session.user.id,
      actorEmail: session.user.email ?? undefined,
      action: 'contact.created',
      resourceType: 'Contact',
      resourceId: contact.id,
      metadata: { firstName: data.firstName, lastName: data.lastName, email: data.email },
    })

    return NextResponse.json({ data: contact }, { status: 201 })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: e.issues }, { status: 400 })
    }
    console.error('[contacts POST]', e)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
