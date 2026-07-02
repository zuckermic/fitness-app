import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { sendEmail } from '@/lib/email'
import { logAudit } from '@/lib/audit'
import { z } from 'zod'

const inviteSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
})

function inviteEmail({
  inviterName,
  orgName,
  inviteUrl,
}: {
  inviterName: string
  orgName: string
  inviteUrl: string
}) {
  return {
    subject: `${inviterName} invited you to join ${orgName} on FounderOS`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f4f4f5; margin: 0; padding: 40px 20px; }
    .card { background: #ffffff; border-radius: 12px; padding: 40px; max-width: 560px; margin: 0 auto; }
    .logo { font-size: 20px; font-weight: 700; color: #6366f1; margin-bottom: 32px; }
    .footer { text-align: center; color: #71717a; font-size: 13px; margin-top: 32px; }
    a { color: #6366f1; }
    .btn { display: inline-block; background: #6366f1; color: #fff !important; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 24px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">FounderOS</div>
    <h2 style="margin-top:0">You have been invited</h2>
    <p><strong>${inviterName}</strong> has invited you to join <strong>${orgName}</strong> on FounderOS — the all-in-one platform for startup founders.</p>
    <a href="${inviteUrl}" class="btn">Accept Invitation</a>
    <p style="color:#71717a;font-size:14px">This link will sign you in or create your account. If you did not expect this invitation, you can safely ignore this email.</p>
    <div class="footer">FounderOS · The all-in-one platform for startup founders</div>
  </div>
</body>
</html>`,
  }
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const orgId = (session.user as Record<string, unknown>).orgId as string
  const userRole = (session.user as Record<string, unknown>).role as string

  if (!['OWNER', 'ADMIN'].includes(userRole)) {
    return NextResponse.json({ error: 'Forbidden: ADMIN or OWNER role required' }, { status: 403 })
  }

  try {
    const { email, role } = inviteSchema.parse(await req.json())

    const org = await db.organization.findUnique({ where: { id: orgId } })
    if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 })

    // If the user already exists, add them to the org immediately
    const existingUser = await db.user.findUnique({ where: { email } })
    if (existingUser) {
      const existingMember = await db.orgMember.findFirst({
        where: { orgId, userId: existingUser.id },
      })
      if (!existingMember) {
        await db.orgMember.create({
          data: { orgId, userId: existingUser.id, role },
        })
      }
    }

    // Build a magic-link style invite URL; Auth.js handles sign-in from here
    const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL}/login?email=${encodeURIComponent(email)}&callbackUrl=${encodeURIComponent('/dashboard')}`

    const inviterName = session.user.name ?? session.user.email ?? 'A teammate'
    const emailContent = inviteEmail({ inviterName, orgName: org.name, inviteUrl })

    await sendEmail({ to: email, ...emailContent })

    await logAudit({
      orgId,
      actorId: session.user.id,
      actorEmail: session.user.email ?? undefined,
      action: 'user.invited',
      resourceType: 'OrgMember',
      metadata: { invitedEmail: email, role },
    })

    return NextResponse.json({ message: 'Invitation sent' })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: e.issues }, { status: 400 })
    }
    console.error('[orgs/invite POST]', e)
    return NextResponse.json({ error: 'Failed to send invitation' }, { status: 500 })
  }
}
