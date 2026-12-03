'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import Link from 'next/link'
import { Check, Loader2, ShieldCheck } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const STEPS = [
  'Provisioning the demo citizen',
  'Confirming Aadhaar + official posting',
  'Opening the full dashboard',
]

// Visits to /demotesting create (or reuse) one shared demo account and sign it
// in. The account is a normal NextAuth user, so every route, dashboard panel
// and the oversight portal behave exactly as they do for a real citizen -
// nothing here is a client-side mock.
export default function DemoAccountBoot() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const started = useRef(false)

  const boot = useCallback(async () => {
    setError('')
    setStep(0)
    try {
      const res = await fetch('/api/demo/account', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Could not create the demo account.')
        return
      }
      setStep(1)

      // Mirror the verified official posting so the oversight portal opens
      // unlocked for this session.
      try {
        sessionStorage.setItem('setu-admin', '1')
        if (data.adminKey) sessionStorage.setItem('setu-admintoken', data.adminKey)
        if (data.official) sessionStorage.setItem('setu-official', JSON.stringify(data.official))
      } catch {}

      setStep(2)
      const signInResult = await signIn('email', {
        email: data.email,
        name: data.name,
        otpToken: data.otpToken,
        redirect: false,
      })
      if (signInResult?.error) {
        setError('The demo account exists but sign-in was refused. Try again.')
        return
      }
      router.replace('/dashboard')
    } catch {
      setError('Could not reach the demo service. Try again.')
    }
  }, [router])

  useEffect(() => {
    if (started.current) return
    started.current = true
    boot()
  }, [boot])

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-16">
      <Card className="w-full max-w-md border-neutral-100 shadow-card dark:border-white/10">
        <CardContent className="p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
              <ShieldCheck size={20} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Demo account</h1>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">Full access, no sign-up.</p>
            </div>
          </div>

          <ol className="space-y-3">
            {STEPS.map((label, i) => {
              const done = step > i
              const active = step === i && !error
              return (
                <li key={label} className="flex items-center gap-3 text-sm">
                  <span
                    className={
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ' +
                      (done
                        ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                        : active
                          ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                          : 'bg-neutral-100 text-neutral-400 dark:bg-white/10')
                    }
                  >
                    {done ? <Check size={13} aria-hidden="true" /> : active ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : i + 1}
                  </span>
                  <span className={done ? 'text-neutral-500 dark:text-neutral-400' : 'text-neutral-900 dark:text-white'}>{label}</span>
                </li>
              )
            })}
          </ol>

          {error && (
            <div className="mt-5">
              <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
              <Button className="mt-3 w-full" onClick={boot}>Try again</Button>
            </div>
          )}

          <p className="mt-6 text-center text-[11px] leading-relaxed text-neutral-400">
            The demo citizen can file grievances, join communities, verify documents and open the oversight portal.
            Changes are shared across demo visits. <Link href="/" className="underline">Back to home</Link>.
          </p>
        </CardContent>
      </Card>
    </main>
  )
}
