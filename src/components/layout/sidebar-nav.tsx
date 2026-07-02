'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard, Users, Building2, Activity, Video, Calendar, Mail,
  FileSignature, FileText, FolderOpen, BarChart3, Target, TrendingUp,
  Table2, Share2, Globe, Palette, Receipt, LineChart, Shield, Lock,
  UserPlus, Settings, Zap,
} from 'lucide-react'

const NAV_SECTIONS = [
  {
    label: 'Workspace',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/contacts', label: 'Contacts', icon: Users },
      { href: '/companies', label: 'Companies', icon: Building2 },
      { href: '/timeline', label: 'Timeline', icon: Activity },
    ],
  },
  {
    label: 'Meetings',
    items: [
      { href: '/meetings', label: 'Recordings', icon: Video },
      { href: '/scheduling', label: 'Scheduling', icon: Calendar },
      { href: '/sequences', label: 'Sequences', icon: Mail },
    ],
  },
  {
    label: 'Documents',
    items: [
      { href: '/esign', label: 'E-Sign', icon: FileSignature },
      { href: '/templates', label: 'Templates', icon: FileText },
      { href: '/data-room', label: 'Data Room', icon: FolderOpen },
    ],
  },
  {
    label: 'Fundraising',
    items: [
      { href: '/investors', label: 'Investor CRM', icon: Target },
      { href: '/decks', label: 'Deck Sharing', icon: BarChart3 },
      { href: '/updates', label: 'Updates', icon: TrendingUp },
      { href: '/cap-table', label: 'Cap Table', icon: Table2 },
    ],
  },
  {
    label: 'Growth',
    items: [
      { href: '/linkedin', label: 'LinkedIn Studio', icon: Share2 },
      { href: '/pages', label: 'Landing Pages', icon: Globe },
      { href: '/brand', label: 'Brand Kit', icon: Palette },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/invoicing', label: 'Invoicing', icon: Receipt },
      { href: '/runway', label: 'Runway', icon: LineChart },
      { href: '/compliance', label: 'Compliance', icon: Shield },
      { href: '/vault', label: 'Vault', icon: Lock },
    ],
  },
  {
    label: 'Hiring',
    items: [{ href: '/hiring', label: 'ATS', icon: UserPlus }],
  },
]

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
      {NAV_SECTIONS.map((section) => (
        <div key={section.label}>
          <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-600">
            {section.label}
          </p>
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors',
                    isActive
                      ? 'bg-zinc-800 text-white font-medium'
                      : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}
