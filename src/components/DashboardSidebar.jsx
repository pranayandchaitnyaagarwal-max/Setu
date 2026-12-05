'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { useUi } from '@/lib/ui'
import {
  X,
  Settings,
  LogOut,
  LayoutDashboard,
  FileWarning,
  Lightbulb,
  MessagesSquare,
  Award,
} from 'lucide-react'

const ITEMS = [
  { key: 'overview', href: '/dashboard', labelKey: 'navOverview', icon: LayoutDashboard },
  { key: 'problem', href: '/dashboard/report', labelKey: 'tabProblem', icon: FileWarning },
  { key: 'suggestions', href: '/dashboard/suggestions', labelKey: 'tabSuggestions', icon: Lightbulb },
  { key: 'peer', href: '/dashboard/peer', labelKey: 'tabPeer', icon: MessagesSquare },
  { key: 'achievements', href: '/dashboard/achievements', labelKey: 'tabAchievements', icon: Award },
]

export default function DashboardSidebar({ open, onClose }) {
  const { u } = useUi()
  const pathname = usePathname()

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-72 max-w-[82%] flex-col bg-white p-4 shadow-2xl transition-transform duration-300 dark:bg-neutral-900 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold tracking-tight">{u('menuTitle')}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="relative flex h-10 w-10 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-white/10 lg:h-9 lg:w-9"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="mt-4 flex-1 space-y-1">
          {ITEMS.map((it) => {
            const active = pathname === it.href
            const Icon = it.icon
            return (
              <Link
                key={it.key}
                href={it.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-white/10'
                }`}
              >
                <Icon size={18} /> {u(it.labelKey)}
              </Link>
            )
          })}
          <Link
            href="/dashboard/settings"
            onClick={onClose}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              pathname === '/dashboard/settings'
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-white/10'
            }`}
          >
            <Settings size={18} /> {u('navSettings')}
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/' })}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
        >
          <LogOut size={18} /> {u('navLogout')}
        </button>
      </aside>
    </>
  )
}
