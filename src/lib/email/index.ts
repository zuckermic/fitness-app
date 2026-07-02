import { Resend } from 'resend'

export const resend = new Resend(process.env.RESEND_API_KEY ?? 'placeholder')

const FROM = 'FounderOS <hello@founderos.app>'

function baseLayout(content: string) {
  return `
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
    <div class="logo">⚡ FounderOS</div>
    ${content}
    <div class="footer">FounderOS · The all-in-one platform for startup founders</div>
  </div>
</body>
</html>`
}

export function welcomeEmail({ userName, orgName }: { userName: string; orgName: string }) {
  return {
    subject: `Welcome to FounderOS, ${userName}!`,
    html: baseLayout(`
      <h2 style="margin-top:0">Welcome aboard, ${userName}! 🚀</h2>
      <p>Your organization <strong>${orgName}</strong> is ready. You now have access to 19 tools built for founders — meetings, documents, fundraising, growth, operations, and hiring.</p>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" class="btn">Go to Dashboard →</a>
      <p style="color:#71717a;font-size:14px">Need help? Reply to this email or check our docs.</p>
    `),
  }
}

export function magicLinkEmail({ url }: { url: string }) {
  return {
    subject: 'Your FounderOS sign-in link',
    html: baseLayout(`
      <h2 style="margin-top:0">Sign in to FounderOS</h2>
      <p>Click the button below to sign in. This link expires in 10 minutes and can only be used once.</p>
      <a href="${url}" class="btn">Sign In →</a>
      <p style="color:#71717a;font-size:14px">If you didn't request this, you can safely ignore this email.</p>
    `),
  }
}

export function documentSignedEmail({
  signerName,
  documentTitle,
  downloadUrl,
}: {
  signerName: string
  documentTitle: string
  downloadUrl: string
}) {
  return {
    subject: `✅ "${documentTitle}" has been signed`,
    html: baseLayout(`
      <h2 style="margin-top:0">Document signed</h2>
      <p><strong>${signerName}</strong> has signed <strong>${documentTitle}</strong>.</p>
      <a href="${downloadUrl}" class="btn">Download Signed Copy →</a>
    `),
  }
}

export function investorUpdateEmail({
  updateTitle,
  content,
  unsubscribeUrl,
}: {
  updateTitle: string
  content: string
  unsubscribeUrl: string
}) {
  return {
    subject: updateTitle,
    html: baseLayout(`
      <div style="white-space:pre-wrap;line-height:1.7">${content}</div>
      <hr style="border:none;border-top:1px solid #e4e4e7;margin:32px 0">
      <p style="color:#71717a;font-size:13px">You received this because you are on the investor update list. <a href="${unsubscribeUrl}">Unsubscribe</a></p>
    `),
  }
}

export function activityDigestEmail({
  userName,
  activities,
}: {
  userName: string
  activities: Array<{ title: string; description: string; time: string }>
}) {
  const items = activities
    .map(
      (a) => `
      <div style="padding:12px 0;border-bottom:1px solid #e4e4e7">
        <strong>${a.title}</strong>
        <p style="margin:4px 0;color:#52525b">${a.description}</p>
        <small style="color:#71717a">${a.time}</small>
      </div>
    `
    )
    .join('')
  return {
    subject: `Your FounderOS activity digest`,
    html: baseLayout(`
      <h2 style="margin-top:0">Hi ${userName}, here's what happened</h2>
      ${items}
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" class="btn">View Dashboard →</a>
    `),
  }
}

export async function sendEmail({
  to,
  subject,
  html,
  from = FROM,
}: {
  to: string | string[]
  subject: string
  html: string
  from?: string
}) {
  return resend.emails.send({
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
  })
}
