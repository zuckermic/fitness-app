import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getInitials, formatDate, timeAgo } from '@/lib/utils'
import {
  ArrowLeft,
  Mail,
  Phone,
  ExternalLink,
  Building2,
  Tag,
  Activity,
  Clock,
  Calendar,
  FileText,
  Eye,
  Link2,
  MessageSquare,
  UserPlus,
  GitBranch,
  Pencil,
  ListPlus,
  NotebookPen,
} from 'lucide-react'

// ─── Local types (mirrors Prisma output) ─────────────────────────────────────

type CompanyRow = { id: string; name: string }
type ContactCompanyRow = {
  contactId: string
  companyId: string
  title: string | null
  isPrimary: boolean
  company: CompanyRow
}
type ContactDetail = {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  title: string | null
  linkedinUrl: string | null
  avatarUrl: string | null
  tags: string[]
  notes: string | null
  createdAt: Date
  updatedAt: Date
  deletedAt: Date | null
  orgId: string
  companies: ContactCompanyRow[]
}
type ActivityRecord = {
  id: string
  type: string
  entityType: string
  entityId: string
  metadata: unknown
  actorId: string | null
  createdAt: Date
}

// ─── Metadata ────────────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const contact = await db.contact.findUnique({ where: { id } }) as ContactDetail | null
  if (!contact) return { title: 'Contact Not Found' }
  return {
    title: `${contact.firstName} ${contact.lastName} | FounderOS`,
  }
}

// ─── Activity type config ─────────────────────────────────────────────────────

const activityConfig: Record<
  string,
  { label: string; icon: React.ElementType; color: string }
> = {
  EMAIL_SENT: {
    label: 'Email sent',
    icon: Mail,
    color: 'text-blue-400 bg-blue-500/10',
  },
  EMAIL_OPENED: {
    label: 'Email opened',
    icon: Eye,
    color: 'text-sky-400 bg-sky-500/10',
  },
  MEETING_RECORDED: {
    label: 'Meeting recorded',
    icon: Calendar,
    color: 'text-violet-400 bg-violet-500/10',
  },
  DOCUMENT_VIEWED: {
    label: 'Document viewed',
    icon: Eye,
    color: 'text-amber-400 bg-amber-500/10',
  },
  DOCUMENT_SIGNED: {
    label: 'Document signed',
    icon: FileText,
    color: 'text-emerald-400 bg-emerald-500/10',
  },
  DECK_OPENED: {
    label: 'Deck opened',
    icon: FileText,
    color: 'text-orange-400 bg-orange-500/10',
  },
  LINK_CLICKED: {
    label: 'Link clicked',
    icon: Link2,
    color: 'text-cyan-400 bg-cyan-500/10',
  },
  NOTE_ADDED: {
    label: 'Note added',
    icon: MessageSquare,
    color: 'text-zinc-400 bg-zinc-500/10',
  },
  STAGE_CHANGED: {
    label: 'Stage changed',
    icon: GitBranch,
    color: 'text-indigo-400 bg-indigo-500/10',
  },
  CONTACT_ADDED: {
    label: 'Contact added',
    icon: UserPlus,
    color: 'text-emerald-400 bg-emerald-500/10',
  },
  INVOICE_SENT: {
    label: 'Invoice sent',
    icon: FileText,
    color: 'text-rose-400 bg-rose-500/10',
  },
  INVOICE_PAID: {
    label: 'Invoice paid',
    icon: FileText,
    color: 'text-emerald-400 bg-emerald-500/10',
  },
}

function getActivityConfig(type: string) {
  return (
    activityConfig[type] ?? {
      label: type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()),
      icon: Activity,
      color: 'text-zinc-400 bg-zinc-800',
    }
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const { id } = await params
  const orgId = (session.user as Record<string, unknown>).orgId as string

  const [rawContact, rawActivities] = await Promise.all([
    db.contact.findFirst({
      where: { id, orgId, deletedAt: null },
      include: { companies: { include: { company: true } } },
    }),
    db.activity.findMany({
      where: { orgId, entityType: 'CONTACT', entityId: id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
  ])

  const contact = rawContact as ContactDetail | null
  const activities = rawActivities as ActivityRecord[]

  if (!contact) notFound()

  const primaryCompany =
    contact.companies.find((c) => c.isPrimary) ?? contact.companies[0]

  const fullName = `${contact.firstName} ${contact.lastName}`

  // Partition activities into "recent" (last 7 days) and "older"
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const recentActivities = activities.filter(
    (a) => new Date(a.createdAt) > sevenDaysAgo
  )

  return (
    <div className="flex flex-col h-full">
      {/* Back navigation */}
      <div className="border-b border-zinc-800 px-8 py-3">
        <Link
          href="/contacts"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
        >
          <ArrowLeft className="h-3 w-3" />
          Back to Contacts
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto p-8">
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start">
          {/* Avatar */}
          <Avatar className="h-16 w-16 shrink-0">
            <AvatarFallback className="bg-indigo-500/10 text-lg font-semibold text-indigo-300">
              {getInitials(fullName)}
            </AvatarFallback>
          </Avatar>

          {/* Name + meta */}
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-zinc-100">{fullName}</h1>
            {(contact.title || primaryCompany) && (
              <p className="mt-0.5 text-sm text-zinc-400">
                {[contact.title, primaryCompany?.company.name]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            {contact.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {contact.tags.map((tag) => (
                  <Link key={tag} href={`/contacts?tag=${encodeURIComponent(tag)}`}>
                    <Badge
                      variant="secondary"
                      className="text-xs cursor-pointer hover:bg-zinc-700 transition-colors"
                    >
                      {tag}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link href={`/contacts?editId=${contact.id}`}>
              <Button variant="outline" size="sm">
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
            </Link>
            <Button variant="outline" size="sm">
              <ListPlus className="h-3.5 w-3.5" />
              Add to sequence
            </Button>
            <Button variant="secondary" size="sm">
              <NotebookPen className="h-3.5 w-3.5" />
              Log activity
            </Button>
          </div>
        </div>

        {/* ── Body grid ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: contact details */}
          <div className="space-y-5 lg:col-span-1">
            {/* Contact info card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-zinc-300">
                  Contact Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {contact.email && (
                  <div className="flex items-start gap-2.5">
                    <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <a
                      href={`mailto:${contact.email}`}
                      className="break-all text-indigo-400 transition-colors hover:text-indigo-300"
                    >
                      {contact.email}
                    </a>
                  </div>
                )}
                {contact.phone && (
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <a
                      href={`tel:${contact.phone}`}
                      className="text-zinc-300 hover:text-zinc-100 transition-colors"
                    >
                      {contact.phone}
                    </a>
                  </div>
                )}
                {contact.linkedinUrl && (
                  <div className="flex items-center gap-2.5">
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <a
                      href={contact.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-400 transition-colors hover:text-indigo-300"
                    >
                      LinkedIn profile
                    </a>
                  </div>
                )}
                {primaryCompany && (
                  <div className="flex items-center gap-2.5">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <span className="text-zinc-300">
                      {primaryCompany.company.name}
                      {primaryCompany.title && (
                        <span className="ml-1 text-zinc-500">
                          · {primaryCompany.title}
                        </span>
                      )}
                    </span>
                  </div>
                )}
                {contact.tags.length > 0 && (
                  <div className="flex items-start gap-2.5">
                    <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <div className="flex flex-wrap gap-1">
                      {contact.tags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="text-[10px]"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Divider + meta */}
                <div className="border-t border-zinc-800 pt-3 space-y-1 text-xs text-zinc-600">
                  <p>Added {formatDate(contact.createdAt)}</p>
                  <p>Updated {formatDate(contact.updatedAt)}</p>
                </div>
              </CardContent>
            </Card>

            {/* Notes card */}
            {contact.notes && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-zinc-300">Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap text-sm text-zinc-400">
                    {contact.notes}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* All companies card */}
            {contact.companies.length > 1 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-zinc-300">
                    Companies
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {contact.companies.map((cc) => (
                    <div key={cc.companyId} className="flex items-center gap-2.5">
                      <div className="h-6 w-6 flex items-center justify-center rounded-md bg-zinc-800 shrink-0">
                        <Building2 className="h-3 w-3 text-zinc-400" />
                      </div>
                      <div>
                        <p className="text-sm text-zinc-300">{cc.company.name}</p>
                        {cc.title && (
                          <p className="text-xs text-zinc-500">{cc.title}</p>
                        )}
                      </div>
                      {cc.isPrimary && (
                        <Badge
                          variant="secondary"
                          className="ml-auto text-[10px]"
                        >
                          Primary
                        </Badge>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Recent interactions summary */}
            {recentActivities.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-zinc-300">
                    Recent Interactions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-xs text-zinc-500">Last 7 days</p>
                  <div className="space-y-1.5">
                    {recentActivities.slice(0, 5).map((activity) => {
                      const cfg = getActivityConfig(activity.type)
                      return (
                        <div
                          key={activity.id}
                          className="flex items-center gap-2 text-xs"
                        >
                          <div
                            className={`h-1.5 w-1.5 rounded-full ${cfg.color.split(' ')[0].replace('text-', 'bg-')}`}
                          />
                          <span className="text-zinc-400">{cfg.label}</span>
                          <span className="ml-auto text-zinc-600">
                            {timeAgo(activity.createdAt)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  <p className="pt-1 text-xs font-medium text-indigo-400">
                    {recentActivities.length} interaction
                    {recentActivities.length !== 1 ? 's' : ''} this week
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right: activity timeline */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm text-zinc-300">
                  <Activity className="h-3.5 w-3.5 text-zinc-500" />
                  Activity Timeline
                  {activities.length > 0 && (
                    <Badge variant="secondary" className="ml-auto text-[10px]">
                      {activities.length}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {activities.length === 0 ? (
                  <div className="flex flex-col items-center py-16 text-center">
                    <div className="mb-3 rounded-full bg-zinc-800 p-4">
                      <Clock className="h-8 w-8 text-zinc-600" />
                    </div>
                    <p className="text-sm font-medium text-zinc-400">
                      No activity yet
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-zinc-600">
                      Activities appear here when you send emails, record
                      meetings, share documents, and more.
                    </p>
                  </div>
                ) : (
                  <div className="relative px-5 py-2">
                    {/* Vertical line */}
                    <div className="absolute left-[2.125rem] top-4 bottom-4 w-px bg-zinc-800" />

                    {activities.map((activity, i) => {
                      const cfg = getActivityConfig(activity.type)
                      const Icon = cfg.icon
                      const isFirst = i === 0
                      const meta = activity.metadata as Record<string, unknown>

                      return (
                        <div
                          key={activity.id}
                          className={`relative flex items-start gap-3 py-3.5 ${
                            i !== activities.length - 1
                              ? 'border-b border-zinc-800/50'
                              : ''
                          }`}
                        >
                          {/* Icon bubble */}
                          <div
                            className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-zinc-700 mt-0.5 ${cfg.color}`}
                          >
                            <Icon className="h-3 w-3" />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={`text-sm font-medium ${
                                  isFirst ? 'text-zinc-200' : 'text-zinc-300'
                                }`}
                              >
                                {cfg.label}
                              </p>
                              <time
                                className="shrink-0 text-xs text-zinc-600"
                                dateTime={new Date(activity.createdAt).toISOString()}
                                title={formatDate(activity.createdAt)}
                              >
                                {timeAgo(activity.createdAt)}
                              </time>
                            </div>

                            {/* Metadata details */}
                            {meta && typeof meta === 'object' && (
                              <div className="mt-0.5 space-y-0.5">
                                {typeof meta.subject === 'string' && (
                                  <p className="text-xs text-zinc-500 truncate">
                                    {meta.subject}
                                  </p>
                                )}
                                {typeof meta.title === 'string' && (
                                  <p className="text-xs text-zinc-500 truncate">
                                    {meta.title}
                                  </p>
                                )}
                                {typeof meta.note === 'string' && (
                                  <p className="text-xs text-zinc-500 line-clamp-2">
                                    {meta.note}
                                  </p>
                                )}
                                {typeof meta.fromStage === 'string' &&
                                  typeof meta.toStage === 'string' && (
                                    <p className="text-xs text-zinc-500">
                                      {meta.fromStage} → {meta.toStage}
                                    </p>
                                  )}
                              </div>
                            )}

                            <p className="mt-0.5 text-[11px] text-zinc-700">
                              {formatDate(activity.createdAt)}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
