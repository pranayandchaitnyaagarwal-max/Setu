'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Check,
  Clock3,
  LayoutDashboard,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { EASE } from '@/lib/motion'
import { useUi } from '@/lib/ui'
import { useRt } from '@/lib/rt'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'

import { INDIAN_STATES, DISTRICTS_BY_STATE } from '@/lib/india'
import { assessOfficialEmail } from '@/lib/identity'

function BrandBar() {
  const tr = useRt()
  return (
    <div className="sticky top-0 z-20 border-b border-neutral-200/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-neutral-950/80">
      <div className="section-shell flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-950 text-sm font-bold text-white dark:bg-white dark:text-neutral-950">AS</span>
          <span className="text-sm font-semibold tracking-tight">{tr('Sabka Adhikar')}</span>
        </Link>
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">Oversight Portal</span>
      </div>
    </div>
  )
}

function PasswordGate({ onSuccess }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState(false)
  const [busy, setBusy] = useState(false)
  const { u } = useUi()
  const submit = async (e) => {
    e.preventDefault()
    setErr(false)
    setBusy(true)
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      })
      if (res.ok) {
        onSuccess(pw)
      } else {
        setErr(true)
      }
    } catch {
      setErr(true)
    }
    setBusy(false)
  }
  return (
    <div className="mx-auto mt-16 max-w-md">
      <Card className="border-neutral-100 shadow-card dark:border-white/10">
        <CardContent className="p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"><Lock size={18} aria-hidden="true" /></div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">{u('adminAccess')}</h1>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">{u('adminOversightPortal')}</p>
            </div>
          </div>
          <form onSubmit={submit}>
            <Label htmlFor="admin-pw">{u('adminAccessPassword')}</Label>
            <Input
              id="admin-pw"
              type="password"
              autoComplete="off"
              placeholder="••••••••••••"
              value={pw}
              onChange={(e) => { setPw(e.target.value); setErr(false) }}
              className={err ? 'border-red-400 dark:border-red-500/50' : ''}
            />
            {err && <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">{u('adminIncorrect')}</p>}
            <Button type="submit" size="lg" className="mt-4 w-full" disabled={busy}>{busy ? 'Verifying…' : u('adminEnterPortal')}</Button>
          </form>
            <p className="mt-4 text-center text-[11px] text-neutral-400">{u('adminDemoPassword')} <span className="font-mono">ADMIN</span></p>
        </CardContent>
      </Card>
    </div>
  )
}

const POSITIONS = [
  'District Magistrate',
  'Block Development Officer',
  'Panchayat Secretary',
  'Welfare Officer',
  'Social Audit Coordinator',
  'State Nodal Officer',
  'Program Manager',
]

const DISTRICTS = ['Pune', 'Nashik', 'Nagpur', 'Aurangabad', 'Kolhapur', 'Solapur']
const CATEGORIES = ['Biometric Failure', 'Wrongful Exclusion', 'Wage Delay', 'Benefit Not Received']

// Grievances are loaded from /api/grievances (database + seed). See below.
const STATUS_COLORS = {
  Resolved: '#22c55e',
  'Under Review': '#f59e0b',
  Pending: '#3b82f6',
  Rejected: '#ef4444',
}

const DEPARTMENTS = [
  'Revenue / District Administration',
  'Rural Development',
  'Social Welfare',
  'Food & Public Distribution',
  'Health & Family Welfare',
  'Agriculture',
  'Education',
  'Labour & Employment',
  'Women & Child Development',
  'Panchayati Raj',
  'Other',
]

// Three-stage official onboarding:
//   1. Posting details + an official .gov.in / .nic.in mailbox.
//   2. OTP proof that the applicant controls that mailbox.
//   3. A pending_official_verification record for moderator review.
// Nothing here grants dashboard write access; that only happens after a
// moderator confirms the posting against the department directory.
function RegistrationForm({ onComplete }) {
  const { u } = useUi()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    position: POSITIONS[0],
    department: DEPARTMENTS[0],
    district: '',
    state: '',
  })
  const [otp, setOtp] = useState('')
  const [demoCode, setDemoCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [sentTo, setSentTo] = useState('')

  const verdict = useMemo(() => assessOfficialEmail(form.email), [form.email])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const sendCode = async (e) => {
    e?.preventDefault?.()
    setErr('')
    if (!form.name.trim()) return setErr('Please enter your full name.')
    if (!verdict.isGov) return setErr(verdict.message)
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, ''))) return setErr('Please enter a valid 10-digit phone number.')
    if (!form.state) return setErr('Select your state.')
    if (!form.district) return setErr('Select your district.')
    setBusy(true)
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErr(data.error || 'We could not send the code. Try again.')
      } else {
        setDemoCode(data.demoCode || '')
        setSentTo(form.email.trim().toLowerCase())
        setStep(2)
      }
    } catch {
      setErr('We could not reach the verification service. Try again.')
    }
    setBusy(false)
  }

  const confirmCode = async (e) => {
    e.preventDefault()
    setErr('')
    if (!/^\d{6}$/.test(otp)) return setErr('Enter the 6-digit code.')
    setBusy(true)
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, otp }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErr(data.error || 'That code is not valid.')
        setBusy(false)
        return
      }
      const reg = await fetch('/api/officials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          email: form.email.trim().toLowerCase(),
          phone: form.phone.replace(/\D/g, '').slice(0, 10),
          otpToken: data.token,
        }),
      })
      const regData = await reg.json().catch(() => ({}))
      if (!reg.ok) {
        setErr(regData.error || 'We could not record your registration.')
      } else {
        onComplete(regData.official)
      }
    } catch {
      setErr('We could not complete verification. Try again.')
    }
    setBusy(false)
  }

  const shell = (title, desc, children) => (
    <div className="mx-auto mt-16 max-w-xl">
      <Card className="border-neutral-100 shadow-card dark:border-white/10">
        <CardHeader>
          <div className="mb-3 flex items-center gap-2" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={
                  'h-1.5 flex-1 rounded-full ' +
                  (step >= n ? 'bg-neutral-950 dark:bg-white' : 'bg-neutral-200 dark:bg-white/15')
                }
              />
            ))}
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{desc}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  )

  if (step === 2) {
    return shell(
      'Confirm your official mailbox',
      `We sent a 6-digit code to ${sentTo}. It expires in a few minutes.`,
      <form onSubmit={confirmCode} className="space-y-4">
        {demoCode && (
          <p className="rounded-xl bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-700 dark:text-amber-300">
            Demo mode: no mail provider is configured, so your code is <span className="font-mono">{demoCode}</span>.
          </p>
        )}
        <div>
          <Label htmlFor="off-otp">6-digit code</Label>
          <Input
            id="off-otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            maxLength={6}
            value={otp}
            onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '')); setErr('') }}
            className="tracking-[0.4em]"
          />
        </div>
        {err && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">{err}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? 'Verifying.' : 'Verify and submit for review'}
        </Button>
        <button
          type="button"
          onClick={() => { setStep(1); setOtp(''); setErr('') }}
          className="w-full text-center text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
        >
          Use a different email
        </button>
      </form>
    )
  }

  return shell(
    u('adminRegistration'),
    u('adminRegisterDesc'),
    <form onSubmit={sendCode} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="off-name">{u('adminFullName')}</Label>
          <Input id="off-name" placeholder="e.g. S. Deshmukh" value={form.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div>
          <Label htmlFor="off-email">{u('adminEmail')}</Label>
          <Input
            id="off-email"
            type="email"
            placeholder="name@gov.in"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            className={form.email ? (verdict.isGov ? 'border-green-400 dark:border-green-500/50' : 'border-red-400 dark:border-red-500/50') : ''}
          />
          {form.email && (
            <p className={'mt-1.5 text-xs font-medium ' + (verdict.isGov ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400')}>
              {verdict.message}
            </p>
          )}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="off-phone">{u('adminPhone')}</Label>
          <Input id="off-phone" inputMode="numeric" placeholder="10-digit mobile" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
        <div>
          <Label htmlFor="off-position">{u('adminPosition')}</Label>
          <Select id="off-position" value={form.position} onChange={(e) => set('position', e.target.value)}>
            {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="off-dept">Department</Label>
        <Select id="off-dept" value={form.department} onChange={(e) => set('department', e.target.value)}>
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="off-state">{u('adminState')}</Label>
          <Select id="off-state" value={form.state} onChange={(e) => { set('state', e.target.value); set('district', '') }}>
            <option value="">{u('adminSelectState')}</option>
            {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="off-district">{u('adminDistrict')}</Label>
          <Select id="off-district" value={form.district} disabled={!form.state} onChange={(e) => set('district', e.target.value)}>
            <option value="">{u('adminSelectDistrict')}</option>
            {(DISTRICTS_BY_STATE[form.state] || []).map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
        </div>
      </div>
      {err && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">{err}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? 'Sending code.' : 'Send verification code'}
      </Button>
      <p className="text-center text-[11px] leading-relaxed text-neutral-400">
        We verify the mailbox first, then a moderator confirms your posting against the department directory. Nothing is
        approved on the strength of an email address alone.
      </p>
    </form>
  )
}

const CONFIDENCE_COPY = {
  high: 'High confidence - role account pattern matched, queued for fast-track review.',
  standard: 'Standard review - government domain confirmed, posting must be checked in the department directory.',
  none: 'Not a government mailbox.',
}

function PendingNotice({ official, onContinue }) {
  const tr = useRt()
  return (
    <div className="mx-auto mt-12 max-w-2xl px-4 sm:px-6">
      <Card className="border-amber-300/60 shadow-card dark:border-amber-400/30">
        <CardContent className="p-7">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <Clock3 size={20} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">{tr('Official verification pending')}</h1>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                Your government mailbox is confirmed. Your posting is now queued for moderator review.
              </p>
            </div>
          </div>

          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-xs uppercase tracking-wide text-neutral-400">Name</dt><dd className="font-medium">{official.name}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide text-neutral-400">Official email</dt><dd className="font-medium break-all">{official.email}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide text-neutral-400">Posting</dt><dd className="font-medium">{official.position}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide text-neutral-400">Department</dt><dd className="font-medium">{official.department || 'Not provided'}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide text-neutral-400">District</dt><dd className="font-medium">{official.district}, {official.state}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide text-neutral-400">Status</dt><dd className="font-medium text-amber-600 dark:text-amber-300">Pending official verification</dd></div>
          </dl>

          <div className="mt-5 rounded-2xl bg-neutral-100 p-4 text-xs leading-relaxed text-neutral-600 dark:bg-white/5 dark:text-neutral-300">
            <p className="font-semibold text-neutral-900 dark:text-white">{CONFIDENCE_COPY[official.confidence] || CONFIDENCE_COPY.standard}</p>
            <p className="mt-1.5">
              While pending, this account is read-only: you can see district grievances but cannot change their status.
              Once a moderator confirms the posting, access unlocks for six months. Officials transfer often, so we
              re-confirm the posting every six months and drop the account back to review if it lapses.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {onContinue && <Button onClick={onContinue}>Open read-only dashboard</Button>}
            <Link href="/"><Button variant="outline">Back to home</Button></Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function DonutChart({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1
  const radius = 52
  const circumference = 2 * Math.PI * radius
  let offset = 0
  return (
    <div className="flex items-center gap-6">
      <svg width="140" height="140" viewBox="0 0 140 140" className="shrink-0">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(128,128,128,0.15)" strokeWidth="16" />
        {data.map((d) => {
          const len = (d.value / total) * circumference
          const seg = (
            <circle
              key={d.label}
              cx="70" cy="70" r={radius} fill="none"
              stroke={d.color} strokeWidth="16"
              strokeDasharray={`${len} ${circumference - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
              style={{ transition: 'stroke-dasharray 0.6s ease' }}
            />
          )
          offset += len
          return seg
        })}
        <text x="70" y="66" textAnchor="middle" className="fill-neutral-950 text-[20px] font-bold dark:fill-white">{total}</text>
        <text x="70" y="84" textAnchor="middle" className="fill-neutral-400 text-[9px] uppercase tracking-widest">grievances</text>
      </svg>
      <ul className="space-y-2">
        {data.map((d) => (
          <li key={d.label} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
            <span className="text-neutral-600 dark:text-neutral-300">{d.label}</span>
            <span className="ml-auto font-semibold tabular-nums">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function BarChart({ data }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="flex h-52 items-end justify-between gap-3 pt-4">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-2">
          <span className="text-xs font-semibold tabular-nums">{d.value}</span>
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: `${(d.value / max) * 100}%` }}
            transition={{ duration: 0.7, ease: EASE }}
            className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-neutral-950 to-neutral-500 dark:from-white dark:to-neutral-500"
            title={d.label}
          />
          <span className="text-center text-[10px] leading-tight text-neutral-500 dark:text-neutral-400">{d.label.split(' ')[0]}</span>
        </div>
      ))}
    </div>
  )
}

function AiSummary({ grievances }) {
  const { u } = useUi()
  const summary = useMemo(() => {
    if (!grievances.length) return u('adminAiNone')
    const byCat = {}
    const byDist = {}
    for (const g of grievances) {
      byCat[g.category] = (byCat[g.category] || 0) + 1
      byDist[g.district] = (byDist[g.district] || 0) + 1
    }
    const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0]
    const topDist = Object.entries(byDist).sort((a, b) => b[1] - a[1])[0]
    const pending = grievances.filter((g) => g.status !== 'Resolved').length
    return `Across ${Object.keys(byDist).length} districts, ${grievances.length} grievances were logged. "${topCat[0]}" is the dominant category (${topCat[1]} cases), concentrated in ${topDist[0]}. ${pending} remain open — prioritise biometric re-enrolment drives and Gram Sabha verification to clear the backlog.`
  }, [grievances])

  return (
    <Card className="border-neutral-100 bg-neutral-950 text-white shadow-card dark:border-white/10">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 text-white/60">
          <Sparkles size={16} aria-hidden="true" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">{u('adminAiSummary')}</span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-white/85">{summary}</p>
      </CardContent>
    </Card>
  )
}

function OfficialQueue({ adminToken }) {
  const [rows, setRows] = useState([])
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState('')
  const [loaded, setLoaded] = useState(false)

  const load = () => {
    fetch('/api/officials', { headers: { 'x-admin-key': adminToken || '' } })
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d.officials)) setRows(d.officials); setLoaded(true) })
      .catch(() => setLoaded(true))
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (row, action) => {
    setBusy(row.id)
    setNote('')
    try {
      const res = await fetch('/api/officials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': adminToken || '' },
        body: JSON.stringify({ id: row.id, action, reviewedBy: 'Oversight' }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setNote(`${row.email} ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'updated'}.`)
        load()
        setTimeout(() => setNote(''), 3000)
      } else {
        setNote(data.error || 'Could not update that official.')
      }
    } catch {
      setNote('Could not update that official.')
    }
    setBusy('')
  }

  const pending = rows.filter((r) => r.status === 'pending_official_verification')
  const confirmed = rows.filter((r) => r.status === 'verified')

  const rowView = (r) => (
    <div key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{r.name}</p>
        <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">{r.email}</p>
      </div>
      <Badge variant="outline" className="text-[11px]">{r.position}</Badge>
      {r.confidence === 'high' && <Badge variant="secondary" className="text-[11px]">High confidence</Badge>}
      <span className="text-xs text-neutral-500 dark:text-neutral-400">{r.district}, {r.state}</span>
      {r.status === 'verified' && r.reverifyAt && (
        <span className="text-[11px] text-neutral-400">re-verify {new Date(r.reverifyAt).toLocaleDateString()}</span>
      )}
      <div className="ml-auto flex items-center gap-2">
        {r.status === 'pending_official_verification' ? (
          <>
            <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => act(r, 'reject')}>
              <X size={13} className="mr-1" aria-hidden="true" /> Reject
            </Button>
            <Button size="sm" disabled={busy === r.id} onClick={() => act(r, 'approve')}>
              <Check size={13} className="mr-1" aria-hidden="true" /> Approve posting
            </Button>
          </>
        ) : (
          <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => act(r, 'reverify')}>
            <RefreshCw size={13} className="mr-1" aria-hidden="true" /> Mark re-verified
          </Button>
        )}
      </div>
    </div>
  )

  return (
    <Card className="border-neutral-100 shadow-card dark:border-white/10">
      <CardHeader>
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-neutral-400" aria-hidden="true" />
          <CardTitle className="text-base">Official verification queue</CardTitle>
        </div>
        <CardDescription>
          Government mailboxes are confirmed automatically; the posting is not. Approve only after checking the
          department directory.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {note && <p className="mx-5 mt-4 inline-block rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-neutral-950">{note}</p>}
        <div className="mt-3 divide-y divide-neutral-100 dark:divide-white/10">
          {pending.map(rowView)}
          {pending.length === 0 && (
            <p className="px-5 py-4 text-sm text-neutral-500 dark:text-neutral-400">
              {loaded ? 'No postings waiting for review.' : 'Loading queue.'}
            </p>
          )}
        </div>
        {confirmed.length > 0 && (
          <>
            <p className="border-t border-neutral-100 px-5 pt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400 dark:border-white/10">
              Confirmed postings
            </p>
            <div className="divide-y divide-neutral-100 dark:divide-white/10">{confirmed.map(rowView)}</div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function Dashboard({ official, adminToken }) {
  const scoped = ['District Magistrate', 'Block Development Officer', 'Panchayat Secretary'].includes(official.position)
  // Older sessions stored an official before the review workflow existed, so
  // only an explicit pending status locks the dashboard.
  const isPending = official.status === 'pending_official_verification'
  const [district, setDistrict] = useState(scoped ? official.district : 'All')
  const [grievances, setGrievances] = useState([])
  const [saving, setSaving] = useState(null)
  const [toast, setToast] = useState('')

  const load = () => {
    fetch('/api/grievances')
      .then((r) => r.json())
      .then((d) => { if (d.grievances) setGrievances(d.grievances) })
      .catch(() => {})
  }

  useEffect(() => {
    let active = true
    fetch('/api/grievances')
      .then((r) => r.json())
      .then((d) => { if (active && d.grievances) setGrievances(d.grievances) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const { u } = useUi()
  const realDistricts = [...new Set(grievances.map((g) => g.district).filter(Boolean))].sort()
  const districts = realDistricts.length ? realDistricts : DISTRICTS
  const visible = district === 'All' ? grievances : grievances.filter((g) => g.district === district)

  const updateStatus = async (g, nextStatus) => {
    if (isPending) {
      setToast('Your posting is pending verification - status changes are locked.')
      setTimeout(() => setToast(''), 3500)
      return
    }
    setSaving(g.trackingId)
    setToast('')
    try {
      const res = await fetch('/api/grievances', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': adminToken || '' },
        body: JSON.stringify({ trackingId: g.trackingId, status: nextStatus }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        setGrievances((prev) => prev.map((x) => (x.trackingId === g.trackingId ? { ...x, status: nextStatus, resolution: data.grievance?.resolution ?? x.resolution } : x)))
        setToast(`${g.trackingId} → ${nextStatus}`)
        setTimeout(() => setToast(''), 2500)
      } else {
        setToast(data.error || 'Update failed')
        setTimeout(() => setToast(''), 3500)
      }
    } catch {
      setToast('Update failed')
      setTimeout(() => setToast(''), 3500)
    }
    setSaving(null)
  }

  const statusData = ['Resolved', 'Under Review', 'Pending', 'Rejected'].map((s) => ({
    label: s,
    value: visible.filter((g) => g.status === s).length,
    color: STATUS_COLORS[s],
  }))
  const catData = CATEGORIES.map((c) => ({ label: c, value: visible.filter((g) => g.category === c).length }))

  const districtCounts = districts.map((d) => ({
    district: d,
    total: grievances.filter((g) => g.district === d).length,
    open: grievances.filter((g) => g.district === d && g.status !== 'Resolved').length,
  }))

  return (
      <div className="mx-auto mt-10 max-w-content px-6">
        <Card className="overflow-hidden border-neutral-100 shadow-card dark:border-white/10">
          <div className="bg-gradient-to-br from-neutral-950 to-neutral-800 p-6 text-white dark:from-white dark:to-neutral-200 dark:text-neutral-950 sm:p-8">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60 dark:text-neutral-950/60">
              <LayoutDashboard size={14} aria-hidden="true" /> {u('adminOversightDashboard')}
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{u('adminGrievanceIntelligence')}</h1>
            <p className="mt-1 text-sm text-white/70 dark:text-neutral-950/70">
              {official.name} · {official.position} · {official.district}, {official.state}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant={isPending ? 'secondary' : 'success'}>
                {isPending ? 'Pending official verification' : 'Government posting confirmed'}
              </Badge>
              {official.confidence === 'high' && (
                <span className="rounded-full border border-white/25 px-3 py-1 text-[11px] font-medium text-white/80">
                  Role pattern matched
                </span>
              )}
              {official.reverifyAt && !isPending && (
                <span className="text-[11px] text-white/60 dark:text-neutral-950/60">
                  Re-verify by {new Date(official.reverifyAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
          {isPending && (
            <div className="border-t border-amber-300/50 bg-amber-50 px-6 py-3 text-xs leading-relaxed text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
              <span className="font-semibold">Read-only until a moderator confirms your posting.</span>{' '}
              You can review district grievances, but status changes are locked. Confirmed postings are re-checked every
              six months because officials transfer.
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-white px-6 py-3 dark:bg-neutral-900">
            <div className="flex items-center gap-2">
              {!scoped && (
                <>
                  <MapPin size={15} className="text-neutral-400" aria-hidden="true" />
                  <Select value={district} onChange={(e) => setDistrict(e.target.value)} className="h-9 w-auto py-1 text-sm">
                    <option value="All">{u('adminAllDistricts')}</option>
                    {districts.map((d) => <option key={d} value={d}>{d}</option>)}
                  </Select>
                </>
              )}
            </div>
            <Link href="/">
              <Button variant="ghost" size="sm"><ArrowLeft size={15} className="mr-1.5" aria-hidden="true" /> {u('adminExit')}</Button>
            </Link>
          </div>
        </Card>

        {!isPending && (
          <div className="mt-6">
            <OfficialQueue adminToken={adminToken} />
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="border-neutral-100 shadow-card dark:border-white/10 lg:col-span-1">
          <CardHeader><CardTitle className="text-base">{u('adminStatusDistribution')}</CardTitle></CardHeader>
          <CardContent><DonutChart data={statusData} /></CardContent>
        </Card>
        <Card className="border-neutral-100 shadow-card dark:border-white/10 lg:col-span-2">
          <CardHeader><CardTitle className="text-base">{u('adminByCategory')}</CardTitle></CardHeader>
          <CardContent><BarChart data={catData} /></CardContent>
        </Card>
      </div>

      <div className="mt-5">
        <AiSummary grievances={visible} />
      </div>

      <h2 className="mt-8 text-lg font-semibold tracking-tight">{u('adminDistrictBreakdown')}</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {districtCounts.map((d) => (
          <Card key={d.district} className="border-neutral-100 shadow-card dark:border-white/10">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin size={16} className="text-neutral-400" aria-hidden="true" />
                  <span className="font-semibold">{d.district}</span>
                </div>
                <Badge variant={d.open > 0 ? 'secondary' : 'success'}>{d.open} {u('adminOpen')}</Badge>
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums">{d.total}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{u('adminTotalGrievances')}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <h2 className="mt-8 text-lg font-semibold tracking-tight">{u('adminRecentGrievances')}</h2>
      {toast && (
        <p className="mt-3 inline-block rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-neutral-950">{toast}</p>
      )}
      <Card className="mt-4 border-neutral-100 shadow-card dark:border-white/10">
        <CardContent className="p-0">
          <div className="divide-y divide-neutral-100 dark:divide-white/10">
            {visible.slice(0, 12).map((g) => (
              <div key={g.trackingId} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <span className="font-mono text-xs text-neutral-400">{g.trackingId}</span>
                <span className="text-sm font-medium">{g.name}</span>
                <Badge variant="outline" className="text-[11px]">{g.category}</Badge>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">{g.district}</span>
                <span className="max-w-[260px] truncate text-xs text-neutral-500 dark:text-neutral-400" title={g.issue}>{g.issue}</span>
                <span className="text-xs text-neutral-400">{g.date}</span>
                <div className="ml-auto flex items-center gap-2">
                  <select
                    disabled={isPending || saving === g.trackingId}
                    value={g.status}
                    onChange={(e) => updateStatus(g, e.target.value)}
                    className="h-8 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-neutral-700 outline-none disabled:opacity-50 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-200"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                  <Badge
                    variant={g.status === 'Resolved' ? 'success' : g.status === 'Rejected' ? 'destructive' : 'secondary'}
                    className="text-[11px]"
                  >
                    {saving === g.trackingId ? 'Saving…' : g.status}
                  </Badge>
                </div>
              </div>
            ))}
            {visible.length === 0 && (
              <p className="px-5 py-6 text-center text-sm text-neutral-500 dark:text-neutral-400">{u('adminNoGrievances')}</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false)
  const [official, setOfficial] = useState(null)
  const [pendingView, setPendingView] = useState(true)

  useEffect(() => {
    setAuthed(sessionStorage.getItem('setu-admin') === '1')
    const raw = sessionStorage.getItem('setu-official')
    if (raw) {
      try { setOfficial(JSON.parse(raw)) } catch {}
    }
  }, [])

  const complete = (off) => {
    sessionStorage.setItem('setu-official', JSON.stringify(off))
    setOfficial(off)
    setPendingView(true)
  }

  const isPending = official?.status === 'pending_official_verification'

  return (
    <main className="min-h-screen pb-24">
      <BrandBar />
      {!authed ? (
        <PasswordGate onSuccess={(pw) => { sessionStorage.setItem('setu-admin', '1'); sessionStorage.setItem('setu-admintoken', pw); setAuthed(true) }} />
      ) : !official ? (
        <RegistrationForm onComplete={complete} />
      ) : isPending && pendingView ? (
        <PendingNotice official={official} onContinue={() => setPendingView(false)} />
      ) : (
        <Dashboard official={official} adminToken={sessionStorage.getItem('setu-admintoken') || 'ADMIN'} />
      )}
    </main>
  )
}
