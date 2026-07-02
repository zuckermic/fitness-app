import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { getInitials, formatDate } from '@/lib/utils'
import { PLANS } from '@/lib/stripe'
import { Settings, User, Building2, Users, CreditCard, Key } from 'lucide-react'

export const metadata = { title: 'Settings' }

export default async function SettingsPage({ searchParams }: { searchParams: { tab?: string } }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const orgId = (session.user as Record<string, unknown>).orgId as string
  const userRole = (session.user as Record<string, unknown>).role as string

  const [org, members, apiKeys] = await Promise.all([
    db.organization.findUnique({ where: { id: orgId } }),
    db.orgMember.findMany({
      where: { orgId },
      include: { user: true },
      orderBy: { joinedAt: 'asc' },
    }),
    db.apiKey.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ])

  const plan = org?.plan ?? 'FREE'
  const planInfo = PLANS[plan]

  const planBadgeVariant = { FREE: 'secondary', PRO: 'default', SCALE: 'warning' } as const

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-6 flex items-center gap-3">
        <Settings className="h-5 w-5 text-zinc-400" />
        <h1 className="text-xl font-bold text-zinc-100">Settings</h1>
      </div>

      <Tabs defaultValue={searchParams.tab ?? 'profile'}>
        <TabsList className="mb-6">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="organization">Organization</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
          <TabsTrigger value="api">API Keys</TabsTrigger>
        </TabsList>

        {/* Profile */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><User className="h-4 w-4" /> Profile</CardTitle>
              <CardDescription>Your personal account information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={session.user.image ?? undefined} />
                  <AvatarFallback className="text-xl">
                    {getInitials(session.user.name ?? session.user.email ?? '?')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-zinc-100">{session.user.name}</p>
                  <p className="text-sm text-zinc-400">{session.user.email}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Organization */}
        <TabsContent value="organization">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Building2 className="h-4 w-4" /> Organization</CardTitle>
              <CardDescription>Your workspace settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs text-zinc-500 mb-1">Name</p>
                <p className="font-medium text-zinc-200">{org?.name}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 mb-1">Slug</p>
                <p className="font-mono text-sm text-zinc-400">{org?.slug}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 mb-1">Plan</p>
                <Badge variant={planBadgeVariant[plan as keyof typeof planBadgeVariant] ?? 'secondary'}>
                  {plan}
                </Badge>
              </div>
              {plan !== 'SCALE' && (
                <div className="rounded-lg border border-indigo-800/50 bg-indigo-500/5 p-4">
                  <p className="text-sm font-medium text-indigo-300 mb-1">Upgrade to unlock more</p>
                  <p className="text-xs text-zinc-400 mb-3">
                    Get AI meeting notes, email sequences, e-signatures, and more.
                  </p>
                  <a
                    href="/settings?tab=billing"
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-600 transition-colors"
                  >
                    View plans →
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Team */}
        <TabsContent value="team">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Users className="h-4 w-4" /> Team</CardTitle>
              <CardDescription>{members.length} member{members.length !== 1 ? 's' : ''}</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {members.map((member) => (
                <div key={member.id} className="flex items-center gap-3 border-b border-zinc-800 px-5 py-3.5 last:border-0">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={member.user?.image ?? undefined} />
                    <AvatarFallback className="text-xs">
                      {getInitials(member.user?.name ?? member.user?.email ?? '?')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-200 truncate">{member.user?.name}</p>
                    <p className="text-xs text-zinc-500 truncate">{member.user?.email}</p>
                  </div>
                  <Badge variant={member.role === 'OWNER' ? 'default' : 'secondary'} className="text-[10px]">
                    {member.role}
                  </Badge>
                </div>
              ))}
              {['OWNER', 'ADMIN'].includes(userRole) && (
                <div className="px-5 py-4 border-t border-zinc-800">
                  <form action="/api/orgs/invite" method="POST" className="flex gap-2">
                    <input
                      name="email"
                      type="email"
                      placeholder="teammate@startup.com"
                      className="flex h-9 flex-1 rounded-md border border-zinc-700 bg-zinc-800 px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="submit"
                      className="rounded-md bg-indigo-500 px-3 text-sm font-medium text-white hover:bg-indigo-600 transition-colors"
                    >
                      Invite
                    </button>
                  </form>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Billing */}
        <TabsContent value="billing">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><CreditCard className="h-4 w-4" /> Billing</CardTitle>
              <CardDescription>Manage your subscription</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-6 rounded-lg border border-zinc-800 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-zinc-200">{planInfo.name} Plan</p>
                    <p className="text-sm text-zinc-500">
                      ${planInfo.monthlyPrice}/month per organization
                    </p>
                  </div>
                  <Badge variant={planBadgeVariant[plan as keyof typeof planBadgeVariant] ?? 'secondary'}>
                    Current
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {Object.entries(PLANS).map(([key, p]) => (
                  <div
                    key={key}
                    className={`rounded-lg border p-4 ${key === plan ? 'border-indigo-500/50 bg-indigo-500/5' : 'border-zinc-800'}`}
                  >
                    <p className="font-medium text-zinc-200">{p.name}</p>
                    <p className="text-xl font-bold text-zinc-100 my-1">
                      ${p.monthlyPrice}<span className="text-xs text-zinc-500 font-normal">/mo</span>
                    </p>
                    <ul className="mt-2 space-y-1">
                      {p.features.map((f) => (
                        <li key={f} className="text-xs text-zinc-500 flex items-center gap-1">
                          <span className="text-emerald-400">✓</span> {f}
                        </li>
                      ))}
                    </ul>
                    {key !== plan && key !== 'FREE' && (
                      <form action="/api/orgs/billing/portal" method="POST" className="mt-3">
                        <button
                          type="submit"
                          className="w-full rounded-md bg-indigo-500 py-1.5 text-xs font-medium text-white hover:bg-indigo-600 transition-colors"
                        >
                          Upgrade to {p.name}
                        </button>
                      </form>
                    )}
                  </div>
                ))}
              </div>

              {org?.stripeCustomerId && (
                <form action="/api/orgs/billing/portal" method="POST" className="mt-4">
                  <button type="submit" className="text-sm text-indigo-400 hover:text-indigo-300">
                    Manage billing in Stripe Portal →
                  </button>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* API Keys */}
        <TabsContent value="api">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Key className="h-4 w-4" /> API Keys</CardTitle>
              <CardDescription>Use API keys to access FounderOS programmatically</CardDescription>
            </CardHeader>
            <CardContent>
              {apiKeys.length === 0 ? (
                <div className="py-8 text-center">
                  <Key className="mx-auto mb-2 h-8 w-8 text-zinc-700" />
                  <p className="text-sm text-zinc-500">No API keys yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {apiKeys.map((key) => (
                    <div key={key.id} className="flex items-center gap-3 rounded-lg border border-zinc-800 p-3">
                      <Key className="h-4 w-4 text-zinc-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-zinc-200">{key.name}</p>
                        <p className="text-xs text-zinc-500">
                          Created {formatDate(key.createdAt)}
                          {key.lastUsedAt && ` · Last used ${formatDate(key.lastUsedAt)}`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
