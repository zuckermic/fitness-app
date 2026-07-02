import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { Badge } from '@/components/ui/badge'
import { Users } from 'lucide-react'
import { ContactsTable } from './contacts-table'

export const metadata = { title: 'Contacts | FounderOS' }

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; tag?: string }>
}) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const orgId = (session.user as Record<string, unknown>).orgId as string
  const params = await searchParams
  const page = Math.max(1, Number(params.page ?? '1'))
  const search = params.search ?? ''
  const tag = params.tag ?? ''
  const limit = 50

  const where = {
    orgId,
    deletedAt: null as null,
    ...(search && {
      OR: [
        { firstName: { contains: search, mode: 'insensitive' as const } },
        { lastName: { contains: search, mode: 'insensitive' as const } },
        { email: { contains: search, mode: 'insensitive' as const } },
      ],
    }),
    ...(tag && { tags: { has: tag } }),
  }

  const [contacts, total] = await Promise.all([
    db.contact.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { companies: { include: { company: true } } },
    }),
    db.contact.count({ where }),
  ])

  return (
    <div className="flex flex-col h-full">
      {/* Page header */}
      <div className="flex items-center justify-between border-b border-zinc-800 px-8 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10">
            <Users className="h-4 w-4 text-indigo-400" />
          </div>
          <h1 className="text-xl font-bold text-zinc-100">Contacts</h1>
          <Badge variant="secondary" className="tabular-nums text-xs">
            {total.toLocaleString()}
          </Badge>
        </div>
        <p className="text-xs text-zinc-500 hidden sm:block">
          {search
            ? `Showing results for "${search}"`
            : 'All contacts in your workspace'}
        </p>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-8">
        <ContactsTable
          initialContacts={
            contacts as Parameters<typeof ContactsTable>[0]['initialContacts']
          }
          total={total}
          page={page}
          limit={limit}
          search={search}
          tag={tag}
        />
      </div>
    </div>
  )
}
