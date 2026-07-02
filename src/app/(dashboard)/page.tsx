import { redirect } from 'next/navigation'
import Link from 'next/link'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { Card, CardContent } from '@/components/ui/card'
import {
  Video, BarChart3, Users, TrendingUp, Receipt, Share2,
  ArrowRight, Activity, Zap,
} from 'lucide-react'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const orgId = (session.user as Record<string, unknown>).orgId as string | undefined

  const [contactCount, documentCount, activityCount, trackingLinkCount] = orgId
    ? await Promise.all([
        db.contact.count({ where: { orgId, deletedAt: null } }),
        db.document.count({ where: { orgId } }),
        db.activity.count({ where: { orgId } }),
        db.trackingLink.count({ where: { orgId } }),
      ])
    : [0, 0, 0, 0]

  const recentActivities = orgId
    ? await db.activity.findMany({
        where: { orgId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      })
    : []

  const stats = [
    { label: 'Contacts', value: contactCount, href: '/contacts', icon: Users, color: 'text-indigo-400' },
    { label: 'Documents', value: documentCount, href: '/esign', icon: BarChart3, color: 'text-emerald-400' },
    { label: 'Activities', value: activityCount, href: '/timeline', icon: Activity, color: 'text-violet-400' },
    { label: 'Tracking Links', value: trackingLinkCount, href: '/decks', icon: TrendingUp, color: 'text-amber-400' },
  ]

  const quickActions = [
    { label: 'Record meeting', icon: Video, href: '/meetings', color: 'bg-indigo-500/10 text-indigo-400' },
    { label: 'Share a deck', icon: BarChart3, href: '/decks', color: 'bg-emerald-500/10 text-emerald-400' },
    { label: 'Add contact', icon: Users, href: '/contacts', color: 'bg-violet-500/10 text-violet-400' },
    { label: 'Send update', icon: TrendingUp, href: '/updates', color: 'bg-amber-500/10 text-amber-400' },
    { label: 'Create invoice', icon: Receipt, href: '/invoicing', color: 'bg-rose-500/10 text-rose-400' },
    { label: 'Post to LinkedIn', icon: Share2, href: '/linkedin', color: 'bg-sky-500/10 text-sky-400' },
  ]

  return (
    <div className="p-8 max-w-5xl">
      {/* Greeting */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-100">
          {getGreeting()}, {session.user.name?.split(' ')[0] ?? 'Founder'} 👋
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Here's what's happening in your workspace.
        </p>
      </div>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Link key={stat.href} href={stat.href}>
              <Card className="cursor-pointer transition-colors hover:border-zinc-700">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2 ${stat.color.replace('text-', 'bg-').replace('-400', '-500/10')}`}>
                      <Icon className={`h-4 w-4 ${stat.color}`} />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-zinc-100">{stat.value}</p>
                      <p className="text-xs text-zinc-500">{stat.label}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Quick actions */}
      <div className="mb-8">
        <h2 className="mb-4 text-sm font-semibold text-zinc-400">Quick actions</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon
            return (
              <Link key={action.href} href={action.href}>
                <Card className="cursor-pointer transition-all hover:border-zinc-700 hover:shadow-lg hover:-translate-y-0.5">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className={`rounded-lg p-2 ${action.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-medium text-zinc-300">{action.label}</span>
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-zinc-600" />
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Recent activity */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-400">Recent activity</h2>
          <Link href="/timeline" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <Card>
          {recentActivities.length === 0 ? (
            <CardContent className="flex flex-col items-center py-12 text-center">
              <div className="mb-4 rounded-full bg-indigo-500/10 p-4">
                <Zap className="h-8 w-8 text-indigo-400" />
              </div>
              <h3 className="mb-1 font-medium text-zinc-200">No activity yet</h3>
              <p className="text-sm text-zinc-500">
                Start by recording a meeting, adding a contact, or sharing a deck.
              </p>
            </CardContent>
          ) : (
            <CardContent className="p-0">
              {recentActivities.map((activity, i) => (
                <div
                  key={activity.id}
                  className={`flex items-start gap-3 px-5 py-3.5 ${i !== recentActivities.length - 1 ? 'border-b border-zinc-800' : ''}`}
                >
                  <div className="mt-0.5 rounded-full bg-zinc-800 p-1.5">
                    <Activity className="h-3 w-3 text-zinc-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-zinc-300">
                      {activity.type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
                    </p>
                    <p className="text-xs text-zinc-600">
                      {new Date(activity.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}
