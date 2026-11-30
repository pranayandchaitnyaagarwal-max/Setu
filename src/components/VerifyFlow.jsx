'use client'

import { useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Loader2,
  LogOut,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import { EASE } from '@/lib/motion'
import { useUi } from '@/lib/ui'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import AvatarUpload from '@/components/AvatarUpload'
import { useAvatar } from '@/lib/useAvatar'

export default function VerifyFlow() {
  const { data: session, status, update } = useSession()
  const router = useRouter()
  const { u } = useUi()
  const [avatar, setAvatar] = useAvatar()

  const [done, setDone] = useState(false)

  // Offline e-KYC (XML) state — the only supported verification method.
  const [offlineFile, setOfflineFile] = useState(null)
  const [offlineResult, setOfflineResult] = useState(null)
  const [offlineLoading, setOfflineLoading] = useState(false)
  const [offlineError, setOfflineError] = useState('')

  const handleOfflineVerify = async (e) => {
    e.preventDefault()
    setOfflineError('')
    setOfflineResult(null)
    if (!offlineFile) {
      setOfflineError('Please upload your Offline e-KYC XML file.')
      return
    }
    if (offlineFile.size > 4 * 1024 * 1024) {
      setOfflineError('That file is too large to be an Offline e-KYC XML (real files are only a few KB).')
      return
    }
    const text = await offlineFile.text().catch(() => '')
    if (!text || !text.includes('<')) {
      setOfflineError('That file does not look like an Aadhaar XML file.')
      return
    }
    setOfflineLoading(true)
    try {
      const res = await fetch('/api/aadhaar/offline-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ xml: text }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.error || 'Verification failed.')
      setOfflineResult(data)
      if (data.verified) {
        setDone(true)
        try {
          await update({ isAadhaarVerified: true, aadhaarLastFour: data.maskedAadhaar?.slice(-4) })
        } catch {}
        setTimeout(() => {
          router.push('/dashboard')
          router.refresh()
        }, 1600)
      }
    } catch (err) {
      setOfflineError(err.message || 'Verification failed.')
    } finally {
      setOfflineLoading(false)
    }
  }

  if (status === 'loading') {
    return <div className="w-full max-w-lg" />
  }

  const user = session?.user
  const image = avatar || user?.image

  return (
    <div className="w-full max-w-lg">
      <div className="mb-6 flex items-center gap-4">
        <AvatarUpload image={image} name={user?.name} onChange={setAvatar} size={40} />
        <div>
          <p className="text-sm font-semibold">{user?.name}</p>
          <p className="text-xs text-neutral-500">{user?.email}</p>
        </div>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => signOut({ callbackUrl: '/login' })}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mr-1.5" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          {u('dashSignOut')}
        </Button>
      </div>

      <div className="glass dark:glass-dark rounded-[2rem] p-6 shadow-card sm:p-8">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-950 text-white">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
          </div>
          <h2 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">{u('verifyTitle')}</h2>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">{u('verifySubtitle')}</p>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div key="done" role="status" aria-live="polite" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.5, ease: EASE }} className="flex flex-col items-center py-6 text-center">
              <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="flex h-20 w-20 items-center justify-center rounded-full bg-green-500/15">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
              </motion.div>
              <h3 className="mt-5 text-xl font-semibold tracking-tight">{u('verifyIdentityVerified')}</h3>
              <p className="mt-2 text-sm text-neutral-500">{u('verifyRedirecting')}</p>
            </motion.div>
          ) : (
            <motion.div key="flow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.35, ease: EASE }}>
              <p className="mb-5 rounded-2xl bg-neutral-50 px-4 py-3 text-left text-[13px] leading-relaxed text-neutral-600 dark:bg-white/5 dark:text-neutral-300">
                <span className="font-semibold text-neutral-900 dark:text-white">Free &amp; official.</span> Download your digitally signed Aadhaar XML from{' '}
                <span className="font-medium">myAadhaar → Offline e-KYC</span>, then upload it here. We verify UIDAI&apos;s digital signature — no OTP, no cost.
              </p>

              <form onSubmit={handleOfflineVerify} className="space-y-5">
                <div>
                  <Label htmlFor="offline-file">Offline e-KYC XML file</Label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-neutral-300 bg-white/60 px-4 py-3.5 text-sm text-neutral-600 transition hover:border-neutral-400 dark:border-white/20 dark:bg-white/5 dark:text-neutral-300">
                    <Upload size={17} className="shrink-0 text-neutral-400" aria-hidden="true" />
                    <span className="truncate">{offlineFile ? offlineFile.name : 'Choose offlineaadhaar.xml'}</span>
                    <input
                      id="offline-file"
                      type="file"
                      accept=".xml,text/xml,application/xml"
                      className="hidden"
                      onChange={(e) => { setOfflineFile(e.target.files?.[0] || null); setOfflineResult(null); setOfflineError('') }}
                    />
                  </label>
                </div>

                {offlineError && <motion.p role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">{offlineError}</motion.p>}

                {offlineResult && (
                  <div className={`rounded-2xl border px-4 py-4 text-sm ${offlineResult.verified ? 'border-green-200 bg-green-500/5 dark:border-green-500/20' : 'border-amber-200 bg-amber-500/5 dark:border-amber-500/20'}`}>
                    <div className="flex items-center gap-2 font-semibold text-green-700 dark:text-green-400">
                      <ShieldCheck size={18} aria-hidden="true" /> Genuine UIDAI document ✓
                    </div>
                    <dl className="mt-3 space-y-1.5 text-neutral-600 dark:text-neutral-300">
                      <div className="flex justify-between gap-4"><dt className="text-neutral-400">Aadhaar</dt><dd className="font-mono font-semibold">{offlineResult.maskedAadhaar}</dd></div>
                      <div className="flex justify-between gap-4"><dt className="text-neutral-400">Name</dt><dd className="font-medium">{offlineResult.ekycName}</dd></div>
                      {offlineResult.dob && <div className="flex justify-between gap-4"><dt className="text-neutral-400">DOB</dt><dd>{offlineResult.dob}</dd></div>}
                      {offlineResult.gender && <div className="flex justify-between gap-4"><dt className="text-neutral-400">Gender</dt><dd>{offlineResult.gender}</dd></div>}
                      {offlineResult.address && <div className="flex justify-between gap-4"><dt className="text-neutral-400">Address</dt><dd className="max-w-[60%] text-right">{offlineResult.address}</dd></div>}
                    </dl>
                    {!offlineResult.verified && (
                      <p className="mt-3 text-xs font-medium text-amber-600 dark:text-amber-400">{offlineResult.message}</p>
                    )}
                  </div>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={offlineLoading || !offlineFile}>
                  {offlineLoading ? (<> <Loader2 size={16} className="mr-2 animate-spin" aria-hidden="true" /> Verifying… </>) : (<> <ShieldCheck size={16} className="mr-2" aria-hidden="true" /> Verify signature &amp; identity</>)}
                </Button>
                <p className="text-center text-[11px] text-neutral-400">Signature checked against UIDAI&apos;s official public key.</p>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
