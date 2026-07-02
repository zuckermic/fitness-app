import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { stripe } from '@/lib/stripe'
import { db } from '@/lib/db'
import { Plan } from '@prisma/client'

const planFromPriceId = (priceId: string | null): Plan => {
  if (priceId === process.env.STRIPE_SCALE_PRICE_ID) return Plan.SCALE
  if (priceId === process.env.STRIPE_PRO_PRICE_ID) return Plan.PRO
  return Plan.FREE
}

export async function POST(req: Request) {
  const body = await req.text()
  const headersList = await headers()
  const sig = headersList.get('stripe-signature')

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET)
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const sub = event.data.object
      const priceId = sub.items.data[0]?.price.id ?? null
      const plan = planFromPriceId(priceId)
      await db.organization.updateMany({
        where: { stripeCustomerId: sub.customer as string },
        data: { plan, stripeSubscriptionId: sub.id },
      })
      break
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object
      await db.organization.updateMany({
        where: { stripeCustomerId: sub.customer as string },
        data: { plan: Plan.FREE, stripeSubscriptionId: null },
      })
      break
    }
    case 'checkout.session.completed': {
      const session = event.data.object
      if (session.customer && session.metadata?.orgId) {
        await db.organization.update({
          where: { id: session.metadata.orgId },
          data: { stripeCustomerId: session.customer as string },
        })
      }
      break
    }
  }

  return NextResponse.json({ received: true })
}
