import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { stripe } from '@/lib/stripe'

export async function POST() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = (session.user as Record<string, unknown>).orgId as string

  const org = await db.organization.findUnique({ where: { id: orgId } })
  if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 })

  if (!org.stripeCustomerId) {
    return NextResponse.json(
      { error: 'No billing account found. Complete a checkout first.' },
      { status: 400 }
    )
  }

  try {
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: org.stripeCustomerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings?tab=billing`,
    })

    return NextResponse.json({ url: portalSession.url })
  } catch (e) {
    console.error('[billing portal POST]', e)
    return NextResponse.json({ error: 'Failed to create billing portal session' }, { status: 500 })
  }
}
