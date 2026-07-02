import Stripe from 'stripe'
import { Plan } from '@prisma/client'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? 'placeholder', {
  apiVersion: '2026-06-24.dahlia',
})

export const PLANS = {
  FREE: {
    name: 'Free',
    priceId: null,
    monthlyPrice: 0,
    features: ['Up to 50 contacts', '10 documents', '1 user', 'Basic dashboard'],
  },
  PRO: {
    name: 'Pro',
    priceId: process.env.STRIPE_PRO_PRICE_ID ?? '',
    monthlyPrice: 49,
    features: [
      'Unlimited contacts',
      'All 19 modules',
      'Up to 5 users',
      'AI meeting notes & briefs',
      'Tracking analytics',
      'Email sequences',
      'E-signature',
    ],
  },
  SCALE: {
    name: 'Scale',
    priceId: process.env.STRIPE_SCALE_PRICE_ID ?? '',
    monthlyPrice: 149,
    features: [
      'Everything in Pro',
      'Custom domain (go.yourdomain.com)',
      'Unlimited users',
      'Priority support',
      'Advanced analytics',
      'White-label tracking',
    ],
  },
} as const

export interface Entitlements {
  maxContacts: number
  maxDocuments: number
  maxUsers: number
  aiEnabled: boolean
  customDomain: boolean
  trackingAnalytics: boolean
  emailSequences: boolean
  esignature: boolean
  dataRoom: boolean
  capTable: boolean
}

export const ENTITLEMENTS: Record<Plan, Entitlements> = {
  FREE: {
    maxContacts: 50,
    maxDocuments: 10,
    maxUsers: 1,
    aiEnabled: false,
    customDomain: false,
    trackingAnalytics: false,
    emailSequences: false,
    esignature: false,
    dataRoom: false,
    capTable: false,
  },
  PRO: {
    maxContacts: -1,
    maxDocuments: -1,
    maxUsers: 5,
    aiEnabled: true,
    customDomain: false,
    trackingAnalytics: true,
    emailSequences: true,
    esignature: true,
    dataRoom: true,
    capTable: false,
  },
  SCALE: {
    maxContacts: -1,
    maxDocuments: -1,
    maxUsers: -1,
    aiEnabled: true,
    customDomain: true,
    trackingAnalytics: true,
    emailSequences: true,
    esignature: true,
    dataRoom: true,
    capTable: true,
  },
}

export function getOrgEntitlements(plan: Plan): Entitlements {
  return ENTITLEMENTS[plan] ?? ENTITLEMENTS.FREE
}
