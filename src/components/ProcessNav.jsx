'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useUi } from '@/lib/ui'

const ITEMS = [
  { key: 'overview', href: '/dashboard', labelKey: 'navOverview' },
  { key: 'problem', href: '/dashboard/report', labelKey: 'tabProblem' },
  { key: 'suggestions', href: '/dashboard/suggestions', labelKey: 'tabSuggestions' },
  { key: 'peer', href: '/dashboard/peer', labelKey: 'tabPeer' },
  { key: 'achievements', href: '/dashboard/achievements', labelKey: 'tabAchievements' },
]

export default function ProcessNav({ active }) {
  const { u } = useUi()
  const pathname = usePathname()
  const current = active || ITEMS.find((i) => i.href === pathname)?.key || 'overview'

  return (
    <nav className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none]">
      <style>{`.no-scrollbar::-webkit-scrollbar{display:none}`}</style>
      <div className="no-scrollbar flex gap-2">
        {ITEMS.map((it) => {
          const isActive = current === it.key
          return (
            <Link
              key={it.key}
              href={it.href}
              className={`whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-neutral-950 text-white shadow-sm dark:bg-white dark:text-neutral-950'
                  : 'border border-neutral-200 text-neutral-600 hover:bg-neutral-950/[0.04] dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/10'
              }`}
            >
              {u(it.labelKey)}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
