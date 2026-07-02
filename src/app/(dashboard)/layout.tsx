import { redirect } from 'next/navigation'
import Link from 'next/link'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { SidebarNav } from '@/components/layout/sidebar-nav'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { getInitials } from '@/lib/utils'
import { signOut } from '@/lib/auth'
import { Zap, Settings, LogOut } from 'lucide-react'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const orgId = (session.user as Record<string, unknown>).orgId as string | undefined
  const org = orgId ? await db.organization.findUnique({ where: { id: orgId } }) : null
  const plan = org?.plan ?? 'FREE'

  const planColors = {
    FREE: 'secondary',
    PRO: 'default',
    SCALE: 'warning',
  } as const

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950">
      {/* Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-zinc-900 bg-zinc-950">
        {/* Logo */}
        <div className="flex items-center gap-2 border-b border-zinc-900 px-4 py-4">
          <div className="rounded-lg bg-indigo-500/10 p-1.5">
            <Zap className="h-5 w-5 text-indigo-400" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-zinc-100 text-sm truncate">FounderOS</p>
            {org && (
              <p className="text-xs text-zinc-500 truncate">{org.name}</p>
            )}
          </div>
          {org && (
            <Badge
              variant={planColors[plan as keyof typeof planColors] ?? 'secondary'}
              className="ml-auto text-[10px] px-1.5 py-0"
            >
              {plan}
            </Badge>
          )}
        </div>

        {/* Nav */}
        <SidebarNav />

        {/* User footer */}
        <div className="border-t border-zinc-900 p-3">
          <div className="flex items-center gap-2">
            <Avatar className="h-7 w-7 shrink-0">
              <AvatarImage src={session.user.image ?? undefined} />
              <AvatarFallback className="text-[10px]">
                {getInitials(session.user.name ?? session.user.email ?? '?')}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-zinc-200 truncate">
                {session.user.name ?? session.user.email}
              </p>
              <p className="text-[10px] text-zinc-500 truncate">{session.user.email}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Link
                href="/settings"
                className="rounded-md p-1 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors"
              >
                <Settings className="h-3.5 w-3.5" />
              </Link>
              <form
                action={async () => {
                  'use server'
                  await signOut({ redirectTo: '/login' })
                }}
              >
                <button
                  type="submit"
                  className="rounded-md p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
