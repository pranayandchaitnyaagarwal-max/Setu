'use client'

import { useEffect, useState } from 'react'
import { LifeBuoy, X } from 'lucide-react'
import { useUi } from '@/lib/ui'
import SahayakChat from '@/components/SahayakChat'

export default function SupportChat() {
  const { u } = useUi()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={u('supportChatOpen')}
        title={u('supportChatOpen')}
        className="fixed bottom-5 right-5 z-[45] flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-900/25 transition hover:scale-105 hover:shadow-xl active:scale-95"
      >
        {open ? <X size={22} /> : <LifeBuoy size={22} />}
      </button>

      {open && (
        <div className="fixed bottom-20 right-5 z-[46] flex h-[min(30rem,calc(100dvh-7rem))] w-[min(22rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-white/10 dark:bg-neutral-900">
          <div className="flex items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-white/10 dark:bg-neutral-900">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                <LifeBuoy size={15} />
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">{u('supportChatTitle')}</p>
                <p className="text-[11px] leading-tight text-emerald-600 dark:text-emerald-400">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 align-middle" /> Sahayak online
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={u('supportChatClose')}
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-neutral-400 transition after:absolute after:-inset-1 after:content-[''] hover:bg-neutral-200 hover:text-neutral-700 dark:hover:bg-white/10 dark:hover:text-neutral-200"
            >
              <X size={16} />
            </button>
          </div>
          <SahayakChat compact />
        </div>
      )}
    </>
  )
}