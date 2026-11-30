'use client'

import { useUi } from '@/lib/ui'
import { useRt } from '@/lib/rt'
import { achievementsFor } from '@/lib/achievements'
import { Trophy, Award, Lock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default function Achievements({ count }) {
  const { u } = useUi()
  const tr = useRt()
  const list = achievementsFor(count)

  return (
    <Card className="border-neutral-100 shadow-card dark:border-white/10">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
            <Trophy size={18} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <CardTitle>{u('achTitle')}</CardTitle>
            <CardDescription>{u('achSubtitle')}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-neutral-500 dark:text-neutral-400">{u('achCount').replace('{n}', String(count))}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {list.map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl border p-4 text-center ${a.unlocked ? 'border-neutral-200 bg-white dark:border-white/10 dark:bg-white/5' : 'border-dashed border-neutral-200 bg-neutral-50 dark:border-white/10 dark:bg-neutral-900'}`}
            >
              <div className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full ${a.unlocked ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950' : 'bg-neutral-100 text-neutral-400 dark:bg-white/5'}`}>
                {a.unlocked ? <Award size={18} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
              </div>
              <p className="text-sm font-semibold">{tr(a.title)}</p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{tr(a.desc)}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
