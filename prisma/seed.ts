import {
  PrismaClient,
  Plan,
  OrgMemberRole,
  DocumentType,
  DocumentStatus,
  EventType,
  ActivityType,
  EntityType,
  TrackingLinkType,
  TrackingEventType,
} from '@prisma/client'

const db = new PrismaClient()

async function main() {
  console.log('Seeding FounderOS demo data...')

  // ── Organization ──────────────────────────────────────────────────────────
  const org = await db.organization.upsert({
    where: { slug: 'acme-startups' },
    update: {},
    create: {
      name: 'Acme Startups',
      slug: 'acme-startups',
      plan: Plan.PRO,
      website: 'https://acmestartups.io',
    },
  })
  console.log('Organization:', org.name)

  // ── User ──────────────────────────────────────────────────────────────────
  const user = await db.user.upsert({
    where: { email: 'demo@founderos.app' },
    update: {},
    create: {
      email: 'demo@founderos.app',
      name: 'Alex Chen',
      emailVerified: new Date(),
    },
  })
  console.log('User:', user.name)

  // ── OrgMember ─────────────────────────────────────────────────────────────
  const existingSeedMember = await db.orgMember.findFirst({
    where: { orgId: org.id, userId: user.id },
  })
  if (!existingSeedMember) {
    await db.orgMember.create({
      data: { orgId: org.id, userId: user.id, role: OrgMemberRole.OWNER },
    })
  }
  console.log('OrgMember: Alex Chen as OWNER')

  // ── Companies ─────────────────────────────────────────────────────────────
  const companies = await Promise.all([
    db.company.create({
      data: {
        orgId: org.id,
        name: 'Sequoia Capital',
        domain: 'sequoiacap.com',
        industry: 'Venture Capital',
        stage: 'Established',
        website: 'https://sequoiacap.com',
        linkedinUrl: 'https://linkedin.com/company/sequoia-capital',
        description: 'Global venture capital firm investing across all stages.',
      },
    }),
    db.company.create({
      data: {
        orgId: org.id,
        name: 'Y Combinator',
        domain: 'ycombinator.com',
        industry: 'Accelerator',
        stage: 'Established',
        website: 'https://ycombinator.com',
        linkedinUrl: 'https://linkedin.com/company/y-combinator',
        description: 'Top startup accelerator and seed fund.',
      },
    }),
    db.company.create({
      data: {
        orgId: org.id,
        name: 'Stripe',
        domain: 'stripe.com',
        industry: 'Fintech',
        stage: 'Public',
        website: 'https://stripe.com',
        linkedinUrl: 'https://linkedin.com/company/stripe',
        description: 'Payments infrastructure for the internet.',
      },
    }),
    db.company.create({
      data: {
        orgId: org.id,
        name: 'Notion',
        domain: 'notion.so',
        industry: 'Productivity',
        stage: 'Growth',
        website: 'https://notion.so',
        linkedinUrl: 'https://linkedin.com/company/notion-so',
        description: 'All-in-one workspace for notes, docs, and collaboration.',
      },
    }),
    db.company.create({
      data: {
        orgId: org.id,
        name: 'Vercel',
        domain: 'vercel.com',
        industry: 'Infrastructure',
        stage: 'Growth',
        website: 'https://vercel.com',
        linkedinUrl: 'https://linkedin.com/company/vercel',
        description: 'Frontend cloud platform for deploying web applications.',
      },
    }),
  ])
  console.log('Companies:', companies.length)

  // ── Contacts ──────────────────────────────────────────────────────────────
  const contactData = [
    {
      firstName: 'Sarah',
      lastName: 'Johnson',
      email: 'sarah@sequoiacap.com',
      title: 'Partner',
      tags: ['investor', 'lead'],
      linkedinUrl: 'https://linkedin.com/in/sarah-johnson-sequoia',
      notes: 'Lead contact at Sequoia. Very interested in our B2B analytics angle.',
    },
    {
      firstName: 'Michael',
      lastName: 'Chang',
      email: 'michael@ycombinator.com',
      title: 'Group Partner',
      tags: ['investor', 'yc'],
      linkedinUrl: 'https://linkedin.com/in/michael-chang-yc',
      notes: 'Wants to see traction metrics. Follow up after we hit 100 customers.',
    },
    {
      firstName: 'Emily',
      lastName: 'Rodriguez',
      email: 'emily@stripe.com',
      title: 'Head of Partnerships',
      tags: ['partner', 'fintech'],
      linkedinUrl: 'https://linkedin.com/in/emily-rodriguez-stripe',
      notes: 'Exploring Stripe integration partnership.',
    },
    {
      firstName: 'David',
      lastName: 'Kim',
      email: 'david@notion.so',
      title: 'Business Development Manager',
      tags: ['partner'],
      linkedinUrl: 'https://linkedin.com/in/david-kim-notion',
      notes: 'Interested in co-marketing opportunities.',
    },
    {
      firstName: 'Jessica',
      lastName: 'Liu',
      email: 'jessica@vercel.com',
      title: 'Developer Relations Lead',
      tags: ['partner', 'technical'],
      linkedinUrl: 'https://linkedin.com/in/jessica-liu-vercel',
      notes: 'Dev rel collaboration for our Next.js template.',
    },
    {
      firstName: 'James',
      lastName: 'Wilson',
      email: 'james@a16z.com',
      title: 'General Partner',
      tags: ['investor', 'strategic'],
      linkedinUrl: 'https://linkedin.com/in/james-wilson-a16z',
      notes: 'Andreessen Horowitz GP. Warm intro via YC network.',
    },
    {
      firstName: 'Priya',
      lastName: 'Patel',
      email: 'priya@benchmark.com',
      title: 'Partner',
      tags: ['investor'],
      linkedinUrl: 'https://linkedin.com/in/priya-patel-benchmark',
      notes: 'Focus on SaaS and marketplace startups.',
    },
    {
      firstName: 'Thomas',
      lastName: 'Anderson',
      email: 'thomas@accel.com',
      title: 'Principal',
      tags: ['investor', 'saas'],
      linkedinUrl: 'https://linkedin.com/in/thomas-anderson-accel',
      notes: 'Accel Partners - enterprise SaaS specialist.',
    },
    {
      firstName: 'Linda',
      lastName: 'Martinez',
      email: 'linda@firstround.com',
      title: 'Partner',
      tags: ['investor', 'b2b'],
      linkedinUrl: 'https://linkedin.com/in/linda-martinez-firstround',
      notes: 'First Round Capital. Strong community and founder support.',
    },
    {
      firstName: 'Kevin',
      lastName: 'Park',
      email: 'kevin@lightspeed.com',
      title: 'Partner',
      tags: ['investor', 'enterprise'],
      linkedinUrl: 'https://linkedin.com/in/kevin-park-lightspeed',
      notes: 'Lightspeed Venture Partners. Enterprise software focus.',
    },
  ]

  const contacts = await Promise.all(
    contactData.map((c) =>
      db.contact.create({ data: { orgId: org.id, ...c } })
    )
  )
  console.log('Contacts:', contacts.length)

  // ── ContactCompany links ───────────────────────────────────────────────────
  await Promise.all([
    db.contactCompany.create({
      data: { contactId: contacts[0].id, companyId: companies[0].id, title: 'Partner', isPrimary: true },
    }),
    db.contactCompany.create({
      data: { contactId: contacts[1].id, companyId: companies[1].id, title: 'Group Partner', isPrimary: true },
    }),
    db.contactCompany.create({
      data: { contactId: contacts[2].id, companyId: companies[2].id, title: 'Head of Partnerships', isPrimary: true },
    }),
    db.contactCompany.create({
      data: { contactId: contacts[3].id, companyId: companies[3].id, title: 'Business Development Manager', isPrimary: true },
    }),
    db.contactCompany.create({
      data: { contactId: contacts[4].id, companyId: companies[4].id, title: 'Developer Relations Lead', isPrimary: true },
    }),
  ])

  // ── Documents ─────────────────────────────────────────────────────────────
  const docs = await Promise.all([
    db.document.create({
      data: {
        orgId: org.id,
        title: 'Acme NDA — Sequoia Capital',
        type: DocumentType.NDA,
        status: DocumentStatus.DRAFT,
        signerEmails: [contacts[0].email!],
        mimeType: 'application/pdf',
        sizeBytes: 142_000,
        createdById: user.id,
      },
    }),
    db.document.create({
      data: {
        orgId: org.id,
        title: 'Series A SAFE — Sarah Johnson',
        type: DocumentType.SAFE,
        status: DocumentStatus.SENT,
        signerEmails: [contacts[0].email!],
        mimeType: 'application/pdf',
        sizeBytes: 220_000,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        createdById: user.id,
      },
    }),
    db.document.create({
      data: {
        orgId: org.id,
        title: 'CTO Offer Letter — Jordan Lee',
        type: DocumentType.OFFER_LETTER,
        status: DocumentStatus.SIGNED,
        signerEmails: ['jordan@acmestartups.io'],
        signedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        mimeType: 'application/pdf',
        sizeBytes: 185_000,
        createdById: user.id,
      },
    }),
  ])
  console.log('Documents:', docs.length)

  // ── Events ────────────────────────────────────────────────────────────────
  const DAY = 24 * 60 * 60 * 1000
  const now = Date.now()

  const events = await Promise.all([
    // Past meeting #1 — with notes
    db.event.create({
      data: {
        orgId: org.id,
        title: 'Intro call with Sequoia',
        eventType: EventType.INVESTOR_CALL,
        startAt: new Date(now - 14 * DAY),
        endAt: new Date(now - 14 * DAY + 3_600_000),
        attendees: [contacts[0].email!, user.email],
        contactIds: [contacts[0].id],
        meetingNotes:
          '## Summary\nGreat initial call with Sarah. She is very interested in our B2B analytics focus and asked about enterprise pilots.\n\n## Key Points\n- Sarah loves the founder-led GTM angle\n- Sequoia looks at Series A at $1M ARR minimum\n- They want a warm re-intro from a portfolio company\n\n## Action Items\n- [ ] Send updated pitch deck by Friday\n- [ ] Intro from David at Notion\n- [ ] Schedule follow-up for next week',
        createdById: user.id,
      },
    }),
    // Past meeting #2 — with notes
    db.event.create({
      data: {
        orgId: org.id,
        title: 'YC Partner Meeting',
        eventType: EventType.MEETING,
        startAt: new Date(now - 7 * DAY),
        endAt: new Date(now - 7 * DAY + 3_600_000),
        attendees: [contacts[1].email!, user.email],
        contactIds: [contacts[1].id],
        meetingNotes:
          '## Summary\nMichael is bullish on the space. Wants to see concrete traction metrics before moving to partner vote.\n\n## Key Points\n- Need 50+ paying customers before they will term-sheet\n- Monthly cohort retention needs to be above 85%\n- YC follow-on fund available for former portfolio companies\n\n## Action Items\n- [ ] Share dashboard access with Michael\n- [ ] Send monthly metrics recap in 30 days',
        createdById: user.id,
      },
    }),
    // Upcoming demo
    db.event.create({
      data: {
        orgId: org.id,
        title: 'Product Demo — Stripe Partnerships',
        eventType: EventType.DEMO,
        startAt: new Date(now + 2 * DAY),
        endAt: new Date(now + 2 * DAY + 3_600_000),
        location: 'Google Meet',
        attendees: [contacts[2].email!, user.email],
        contactIds: [contacts[2].id],
        prepBrief:
          '## Pre-Demo Checklist\n- [ ] Ensure Stripe integration demo env is live\n- [ ] Prepare metrics slide (MRR, growth, top customers)\n- [ ] Practice 60-second value pitch\n- [ ] Have case study PDF ready to share',
        createdById: user.id,
      },
    }),
    // Upcoming investor call
    db.event.create({
      data: {
        orgId: org.id,
        title: 'Series A Deep Dive — a16z',
        eventType: EventType.INVESTOR_CALL,
        startAt: new Date(now + 5 * DAY),
        endAt: new Date(now + 5 * DAY + 5_400_000),
        location: 'Zoom',
        attendees: [contacts[5].email!, user.email],
        contactIds: [contacts[5].id],
        prepBrief:
          '## Agenda\n1. Company overview (5 min)\n2. Market opportunity (10 min)\n3. Traction & metrics (10 min)\n4. Product walkthrough (15 min)\n5. Team & vision (5 min)\n6. Q&A\n\n## Key Metrics to Highlight\n- ARR: $480k\n- MoM growth: 22%\n- NPS: 72\n- Churn: 3.1%',
        createdById: user.id,
      },
    }),
    // Upcoming team sync
    db.event.create({
      data: {
        orgId: org.id,
        title: 'Weekly Team Sync',
        eventType: EventType.MEETING,
        startAt: new Date(now + 1 * DAY),
        endAt: new Date(now + 1 * DAY + 3_600_000),
        location: 'Slack Huddle',
        attendees: [user.email, 'jordan@acmestartups.io', 'cto@acmestartups.io'],
        contactIds: [],
        createdById: user.id,
      },
    }),
  ])
  console.log('Events:', events.length)

  // ── Activities (15) ───────────────────────────────────────────────────────
  const activityData: {
    type: ActivityType
    entityType: EntityType
    entityId: string
    metadata: Record<string, unknown>
  }[] = [
    { type: ActivityType.CONTACT_ADDED, entityType: EntityType.CONTACT, entityId: contacts[0].id, metadata: { name: 'Sarah Johnson', source: 'manual' } },
    { type: ActivityType.CONTACT_ADDED, entityType: EntityType.CONTACT, entityId: contacts[1].id, metadata: { name: 'Michael Chang', source: 'manual' } },
    { type: ActivityType.COMPANY_ADDED, entityType: EntityType.COMPANY, entityId: companies[0].id, metadata: { name: 'Sequoia Capital' } },
    { type: ActivityType.EMAIL_SENT, entityType: EntityType.CONTACT, entityId: contacts[0].id, metadata: { subject: 'Great speaking with you — deck attached', to: contacts[0].email } },
    { type: ActivityType.MEETING_RECORDED, entityType: EntityType.EVENT, entityId: events[0].id, metadata: { title: 'Intro call with Sequoia', durationMin: 45 } },
    { type: ActivityType.DOCUMENT_VIEWED, entityType: EntityType.DOCUMENT, entityId: docs[1].id, metadata: { viewer: contacts[0].email, pages: 12, durationSec: 320 } },
    { type: ActivityType.EMAIL_OPENED, entityType: EntityType.CONTACT, entityId: contacts[0].id, metadata: { subject: 'Great speaking with you — deck attached', openedAt: new Date(now - 11 * DAY).toISOString() } },
    { type: ActivityType.DECK_OPENED, entityType: EntityType.DOCUMENT, entityId: docs[0].id, metadata: { viewer: contacts[2].email, pages: 8, durationSec: 210 } },
    { type: ActivityType.MEETING_RECORDED, entityType: EntityType.EVENT, entityId: events[1].id, metadata: { title: 'YC Partner Meeting', durationMin: 60 } },
    { type: ActivityType.EMAIL_SENT, entityType: EntityType.CONTACT, entityId: contacts[2].id, metadata: { subject: 'Stripe partnership — exploring opportunities', to: contacts[2].email } },
    { type: ActivityType.NOTE_ADDED, entityType: EntityType.CONTACT, entityId: contacts[0].id, metadata: { note: 'Very interested in our analytics story. Re-engage in 2 weeks.' } },
    { type: ActivityType.DOCUMENT_SIGNED, entityType: EntityType.DOCUMENT, entityId: docs[2].id, metadata: { signer: 'jordan@acmestartups.io', signedAt: new Date(now - 7 * DAY).toISOString() } },
    { type: ActivityType.SIGNATURE_COMPLETED, entityType: EntityType.DOCUMENT, entityId: docs[2].id, metadata: { documentTitle: 'CTO Offer Letter — Jordan Lee', allPartiesSigned: true } },
    { type: ActivityType.STAGE_CHANGED, entityType: EntityType.CONTACT, entityId: contacts[5].id, metadata: { from: 'Prospect', to: 'Active', contact: 'James Wilson' } },
    { type: ActivityType.LINK_CLICKED, entityType: EntityType.CONTACT, entityId: contacts[0].id, metadata: { url: 'https://acmestartups.io/demo', campaign: 'investor-outreach' } },
  ]

  await Promise.all(
    activityData.map((a, i) =>
      db.activity.create({
        data: {
          orgId: org.id,
          ...a,
          actorId: user.id,
          createdAt: new Date(now - (activityData.length - i) * 1.5 * DAY),
        },
      })
    )
  )
  console.log('Activities:', activityData.length)

  // ── Tracking Links ─────────────────────────────────────────────────────────
  const link1 = await db.trackingLink.create({
    data: {
      orgId: org.id,
      slug: 'acme-series-a-deck',
      destinationUrl: 'https://docs.google.com/presentation/d/acme-series-a',
      type: TrackingLinkType.DECK,
      recipientEmail: contacts[0].email,
      recipientName: `${contacts[0].firstName} ${contacts[0].lastName}`,
      allowDownload: false,
      requireEmail: false,
      createdById: user.id,
    },
  })

  const link2 = await db.trackingLink.create({
    data: {
      orgId: org.id,
      slug: 'acme-nda-sequoia',
      destinationUrl: 'https://acmestartups.io/docs/nda',
      documentId: docs[0].id,
      type: TrackingLinkType.DOCUMENT,
      recipientEmail: contacts[0].email,
      recipientName: `${contacts[0].firstName} ${contacts[0].lastName}`,
      allowDownload: true,
      requireEmail: true,
      expiresAt: new Date(now + 14 * DAY),
      createdById: user.id,
    },
  })

  const link3 = await db.trackingLink.create({
    data: {
      orgId: org.id,
      slug: 'acme-one-pager',
      destinationUrl: 'https://acmestartups.io/one-pager',
      type: TrackingLinkType.URL,
      allowDownload: false,
      requireEmail: false,
      createdById: user.id,
    },
  })

  // Tracking events for link1 (deck — heavily viewed by Sarah)
  await Promise.all([
    db.trackingEvent.create({
      data: { linkId: link1.id, sessionId: 'sess_sq_001', eventType: TrackingEventType.OPEN, country: 'US', userAgent: 'Mozilla/5.0 Chrome/120', createdAt: new Date(now - 10 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link1.id, sessionId: 'sess_sq_001', eventType: TrackingEventType.PAGE_VIEW, pageNumber: 1, durationSeconds: 45, createdAt: new Date(now - 10 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link1.id, sessionId: 'sess_sq_001', eventType: TrackingEventType.PAGE_VIEW, pageNumber: 2, durationSeconds: 120, createdAt: new Date(now - 10 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link1.id, sessionId: 'sess_sq_001', eventType: TrackingEventType.PAGE_VIEW, pageNumber: 3, durationSeconds: 90, createdAt: new Date(now - 10 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link1.id, sessionId: 'sess_sq_001', eventType: TrackingEventType.PAGE_VIEW, pageNumber: 4, durationSeconds: 200, createdAt: new Date(now - 10 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link1.id, sessionId: 'sess_sq_002', eventType: TrackingEventType.OPEN, country: 'US', userAgent: 'Mozilla/5.0 Safari/17', createdAt: new Date(now - 5 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link1.id, sessionId: 'sess_sq_002', eventType: TrackingEventType.PAGE_VIEW, pageNumber: 1, durationSeconds: 30, createdAt: new Date(now - 5 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link1.id, sessionId: 'sess_sq_002', eventType: TrackingEventType.FORWARD, createdAt: new Date(now - 5 * DAY) },
    }),
  ])

  // Tracking events for link2 (NDA document)
  await Promise.all([
    db.trackingEvent.create({
      data: { linkId: link2.id, sessionId: 'sess_nda_001', eventType: TrackingEventType.OPEN, country: 'US', createdAt: new Date(now - 3 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link2.id, sessionId: 'sess_nda_001', eventType: TrackingEventType.PAGE_VIEW, pageNumber: 1, durationSeconds: 180, createdAt: new Date(now - 3 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link2.id, sessionId: 'sess_nda_001', eventType: TrackingEventType.PAGE_VIEW, pageNumber: 2, durationSeconds: 95, createdAt: new Date(now - 3 * DAY) },
    }),
  ])

  // Tracking events for link3 (one-pager URL)
  await Promise.all([
    db.trackingEvent.create({
      data: { linkId: link3.id, sessionId: 'sess_op_001', eventType: TrackingEventType.OPEN, country: 'US', createdAt: new Date(now - 1 * DAY) },
    }),
    db.trackingEvent.create({
      data: { linkId: link3.id, sessionId: 'sess_op_002', eventType: TrackingEventType.OPEN, country: 'GB', createdAt: new Date(now - 1 * DAY) },
    }),
  ])

  console.log('Tracking links:', 3, '| Tracking events: 13')

  // ── Audit Logs ────────────────────────────────────────────────────────────
  await Promise.all([
    db.auditLog.create({
      data: {
        orgId: org.id,
        actorId: user.id,
        actorEmail: user.email,
        action: 'contact.created',
        resourceType: 'Contact',
        resourceId: contacts[0].id,
        metadata: { name: 'Sarah Johnson', email: contacts[0].email },
        ipAddress: '203.0.113.42',
      },
    }),
    db.auditLog.create({
      data: {
        orgId: org.id,
        actorId: user.id,
        actorEmail: user.email,
        action: 'document.created',
        resourceType: 'Document',
        resourceId: docs[0].id,
        metadata: { title: 'Acme NDA — Sequoia Capital', type: 'NDA' },
        ipAddress: '203.0.113.42',
      },
    }),
    db.auditLog.create({
      data: {
        orgId: org.id,
        actorId: user.id,
        actorEmail: user.email,
        action: 'document.signed',
        resourceType: 'Document',
        resourceId: docs[2].id,
        metadata: { signer: 'jordan@acmestartups.io', documentTitle: 'CTO Offer Letter — Jordan Lee' },
        ipAddress: '198.51.100.17',
      },
    }),
    db.auditLog.create({
      data: {
        orgId: org.id,
        actorId: user.id,
        actorEmail: user.email,
        action: 'member.invited',
        resourceType: 'User',
        metadata: { email: 'cto@acmestartups.io', role: 'ADMIN' },
        ipAddress: '203.0.113.42',
      },
    }),
    db.auditLog.create({
      data: {
        orgId: org.id,
        actorId: user.id,
        actorEmail: user.email,
        action: 'tracking_link.created',
        resourceType: 'TrackingLink',
        resourceId: link1.id,
        metadata: { slug: 'acme-series-a-deck', type: 'DECK', recipient: contacts[0].email },
        ipAddress: '203.0.113.42',
      },
    }),
  ])
  console.log('Audit logs: 5')

  console.log('\nSeed complete. Demo data ready.')
  console.log(`  Org:  ${org.name} (${org.slug}) — plan: ${org.plan}`)
  console.log(`  User: ${user.name} (${user.email})`)
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect())
