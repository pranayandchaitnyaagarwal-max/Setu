'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Landmark,
  Loader2,
  LogOut,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Camera,
  User,
  Globe,
  Sparkles,
} from 'lucide-react'
import { EASE } from '@/lib/motion'
import { useTheme } from '@/lib/theme'
import { SMALL_FILE_MAX, uploadLargeFile } from '@/lib/largeUpload'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import VoiceInput from '@/components/VoiceInput'
import { useLanguage } from '@/lib/language'
import { useUi } from '@/lib/ui'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { INDIAN_STATES, DISTRICTS_BY_STATE, isPointInIndia, countryCodeFromGeo, NOT_IN_INDIA_MSG } from '@/lib/india'
import SuggestionPortal from './SuggestionPortal'
import AvatarUpload from '@/components/AvatarUpload'
import CameraCapture from '@/components/CameraCapture'
import Achievements from '@/components/Achievements'
import PeerConnect from '@/components/PeerConnect'
import { useAvatar } from '@/lib/useAvatar'
import dynamic from 'next/dynamic'

const IndiaProblemMap = dynamic(() => import('@/components/IndiaProblemMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] w-full animate-pulse rounded-2xl border border-neutral-200 bg-neutral-100 dark:border-white/10 dark:bg-neutral-900" />
  ),
})

function formatWelfareId(value) {
  const digits = value.replace(/[^\d]/g, '').slice(0, 8)
  const parts = []
  for (let i = 0; i < digits.length; i += 4) parts.push(digits.slice(i, i + 4))
  const joined = parts.join('-')
  return joined ? `WELF-${joined}` : ''
}

function validateWelfareId(value) {
  return /^WELF-\d{4}-\d{4}$/.test(value.trim())
}

function WelcomeHeader({ user, onAvatarChange }) {
  const { u } = useUi()
  return (
    <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="flex items-center gap-4">
        <AvatarUpload image={user.image} name={user.name} onChange={onAvatarChange} size={56} />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">{u('dashWelcome')}</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{user.name || u('dashCitizen')}</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{user.email}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
        {user.isAadhaarVerified ? (
          <Badge variant="success" className="h-9 px-3.5 text-sm"><BadgeCheck size={16} aria-hidden="true" /> {u('dashVerified')}</Badge>
        ) : (
          <>
            <Badge variant="secondary" className="h-9 px-3.5 text-sm"><ShieldAlert size={16} aria-hidden="true" /> {u('dashPending')}</Badge>
            <Link href="/verify">
              <Button variant="outline" size="sm">{u('dashVerifyAadhaar')}</Button>
            </Link>
          </>
        )}
        {user.aadhaarLastFour && <Badge variant="secondary" className="h-9 px-3.5 text-sm"><Landmark size={15} aria-hidden="true" /> {u('dashAadhaar')} ····{user.aadhaarLastFour}</Badge>}
        <Button variant="ghost" size="sm" onClick={() => signOut({ callbackUrl: '/login' })}><LogOut size={15} className="mr-1.5" aria-hidden="true" /> {u('dashSignOut')}</Button>
      </div>
    </motion.div>
  )
}

function GrievancePortal({ user, onSubmitted }) {
  const { t } = useLanguage()
  const { u, speechLang } = useUi()
  const verified = !!user?.isAadhaarVerified
  const [form, setForm] = useState({ name: '', welfareId: '', issue: '', district: '', state: '' })
  const [coords, setCoords] = useState(null)
  const [locationLabel, setLocationLabel] = useState(null)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [trackingId, setTrackingId] = useState('')
  const [submittedCat, setSubmittedCat] = useState('')
  const [submittedCommunity, setSubmittedCommunity] = useState(null)
  const [attachment, setAttachment] = useState(null)
  const [attachUploading, setAttachUploading] = useState(false)
  const [showCamera, setShowCamera] = useState(false)
  const [locationText, setLocationText] = useState('')
  const [aiCat, setAiCat] = useState(null)
  const classifyRef = useRef({ issue: '', timer: null })
  const fileRef = useRef(null)

  useEffect(() => {
    return () => clearTimeout(classifyRef.current.timer)
  }, [])

  const classifyIssue = (issue) => {
    const txt = String(issue || '').trim()
    const ref = classifyRef.current
    ref.issue = txt
    if (!txt) { setAiCat(null); return }
    setAiCat((prev) => ({ ...prev, loading: true }))
    clearTimeout(ref.timer)
    ref.timer = setTimeout(async () => {
      if (ref.issue !== txt) return
      try {
        const res = await fetch('/api/classify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ issue: txt }),
        })
        const d = await res.json()
        if (ref.issue === txt && d.category) {
          setAiCat({ name: d.category, new: d.new === true, loading: false })
        }
      } catch {
        if (ref.issue === txt) setAiCat((prev) => (prev ? { ...prev, loading: false } : prev))
      }
    }, 500)
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 1073741824) { setError(u('fileTooLarge')); return }
    if (!file.type.startsWith('image/')) { setError(u('onlyImages')); return }
    if (file.size > SMALL_FILE_MAX) {
      setAttachUploading(true)
      setError('')
      try {
        const attachmentId = await uploadLargeFile(file)
        setAttachment({ type: 'staged', name: file.name, attachmentId })
      } catch (err) {
        setError(err?.message || 'Could not upload that file.')
      } finally {
        setAttachUploading(false)
      }
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => setAttachment({ type: 'image', name: file.name, data: reader.result })
    reader.readAsDataURL(file)
    if (fileRef.current) fileRef.current.value = ''
  }

  const onCameraCapture = (dataUrl) => {
    setAttachment({ type: 'image', name: `photo-${Date.now()}.jpg`, data: dataUrl })
    setShowCamera(false)
  }

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setError(t.locationUnavailable)
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        let data = null
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          )
          data = await res.json()
        } catch {
          data = null
        }
        // Authoritative India check: if the geocoder reported a country, it must
        // be India. If the geocoder failed, fall back to the India bounding box.
        const code = countryCodeFromGeo(data)
        const inIndia = code === 'IN' || (!code && isPointInIndia(latitude, longitude))
        if (!inIndia) {
          setError(NOT_IN_INDIA_MSG)
          setLocationLabel(null)
          setLocating(false)
          return
        }
        const stateRaw = data?.principalSubdivision
        const matchedState =
          INDIAN_STATES.find((s) => s === stateRaw) ||
          INDIAN_STATES.find((s) => stateRaw && (stateRaw.includes(s) || s.includes(stateRaw)))
        if (matchedState) {
          const admin = data?.localityInfo?.administrative || []
          const districtFromAdmin =
            admin.find((a) => /district|county/i.test(a.description))?.name ||
            admin.find((a) => a.description === 'city')?.name ||
            data?.city ||
            data?.locality
          const districts = DISTRICTS_BY_STATE[matchedState] || []
          const norm = (x) => (x || '').trim().toLowerCase()
          const matchedDistrict =
            (districtFromAdmin && districts.find((d) => norm(d) === norm(districtFromAdmin))) ||
            (districtFromAdmin &&
              districts.find(
                (d) =>
                  norm(d).includes(norm(districtFromAdmin)) ||
                  norm(districtFromAdmin).includes(norm(d))
              )) ||
            null
          const finalDistrict = matchedDistrict || districtFromAdmin || ''
          // Privacy: store an approximate position only (≈1 km grid), never the
          // exact GPS fix — so grievance dots can't be traced to a precise spot.
          const approx = (v) => Number(v).toFixed(2)
          setCoords({ lat: approx(latitude), lng: approx(longitude) })
          setForm((f) => ({ ...f, state: matchedState, district: finalDistrict }))
          setLocationLabel(`${matchedState}${finalDistrict ? ', ' + finalDistrict : ''}`)
        } else {
          setLocationLabel(null)
        }
        setLocating(false)
      },
      () => {
        setError(t.locationUnavailable)
        setLocating(false)
      }
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || !form.issue.trim()) {
      setError(t.completeFields)
      return
    }
    setSubmitting(true)
    let id = `#G-${Math.floor(10000 + Math.random() * 90000)}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`
    let submittedCat = aiCat?.name || null
    let submittedCommunity = null
    try {
      const res = await fetch('/api/grievances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          welfareId: form.welfareId,
          issue: form.issue.trim(),
          category: submittedCat,
          district: form.district,
          state: form.state,
          lat: coords?.lat,
          lng: coords?.lng,
          attachment: attachment && attachment.type !== 'staged' ? JSON.stringify(attachment) : null,
          attachmentId: attachment?.type === 'staged' ? attachment.attachmentId : null,
          location: locationText || null,
        }),
      })
      const data = await res.json()
      if (data.trackingId) id = data.trackingId
      if (data.category) submittedCat = data.category
      if (data.community) submittedCommunity = data.community
    } catch { }
    setSubmitting(false)
    setTrackingId(id)
    setSubmittedCat(submittedCat)
    setSubmittedCommunity(submittedCommunity)
    onSubmitted?.({
      trackingId: id,
      issue: form.issue,
      state: form.state,
      district: form.district,
      at: Date.now(),
    })
  }

  return (
    <>
    <Card className="border-neutral-100 shadow-card dark:border-white/10"><CardHeader>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950"><ShieldAlert size={18} strokeWidth={1.75} aria-hidden="true" /></div>
          <div>
            <CardTitle>{t.grievanceTitle}</CardTitle>
            <CardDescription>{t.grievanceDesc}</CardDescription>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
        </div>
      </div>
    </CardHeader>
    <CardContent><AnimatePresence mode="wait" initial={false}>
      {trackingId ? (
        <motion.div key="success" role="status" aria-live="polite" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.5, ease: EASE }} className="flex flex-col items-center py-8 text-center">
          <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }} className="flex h-20 w-20 items-center justify-center rounded-full bg-green-500/15">
            <CheckCircle2 size={44} className="text-green-600 dark:text-green-400" aria-hidden="true" />
          </motion.div>
          <h3 className="mt-6 text-xl font-semibold tracking-tight">{t.successTitle}</h3>
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-neutral-50 px-5 py-3 dark:bg-white/5">
            <Check size={15} className="text-green-600 dark:text-green-400" aria-hidden="true" />
            <span className="text-sm font-semibold">{t.trackingLabel}: <span className="tabular-nums">{trackingId}</span></span>
          </div>
          {submittedCat && (
            <p className="mt-3 max-w-md text-sm text-neutral-500 dark:text-neutral-400">
              {t.aiCategorised || 'AI categorised this under'}: <b className="text-neutral-800 dark:text-neutral-100">{submittedCat}</b>
            </p>
          )}
          {submittedCommunity && (
            <p className="mt-2 max-w-md rounded-xl bg-blue-500/10 px-4 py-2.5 text-sm text-blue-700 dark:text-blue-300">
              {submittedCommunity.isNew
                ? u('communityStarted').replace('{name}', submittedCommunity.name)
                : u('communityJoined').replace('{name}', submittedCommunity.name)}
            </p>
          )}
          <Button variant="outline" className="mt-6" onClick={() => { setTrackingId(''); setSubmittedCat(''); setSubmittedCommunity(null); setForm({ name: '', welfareId: '', issue: '', district: '', state: '' }); setCoords(null) }}>{t.another}</Button>
        </motion.div>
      ) : (
        <motion.form key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.98 }} onSubmit={handleSubmit} noValidate className="space-y-5">
          {!verified && (
            <div className="flex items-start gap-3 rounded-2xl bg-amber-500/10 p-4 text-amber-700 dark:text-amber-300">
              <ShieldCheck size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-medium">{u('verifyGateTitle')}</p>
                <p>{u('verifyGateDesc')}</p>
                <Link href="/verify" className="mt-1 inline-block font-semibold underline">{u('verifyGateBtn')}</Link>
              </div>
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="citizen-name">{t.name}</Label>
          <div className="relative">
            <User size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
            <Input id="citizen-name" type="text" autoComplete="name" placeholder={t.placeholderName} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="pl-11 pr-12" />
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              <VoiceInput speechLang={speechLang} translate onResult={(txt) => setForm((f) => ({ ...f, name: txt }))} />
            </div>
          </div>
        </div>
            <div>
              <Label htmlFor="welfare-id">{t.welfareId} <span className="font-normal text-neutral-400">({u('optional') || 'optional'})</span></Label>
              <div className="relative">
                <Input id="welfare-id" type="text" autoComplete="off" placeholder={t.placeholderWelfareId} value={form.welfareId} onChange={(e) => setForm({ ...form, welfareId: formatWelfareId(e.target.value) })} className="pr-12" />
                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                  <VoiceInput speechLang={speechLang} numeric onResult={(txt) => setForm((f) => ({ ...f, welfareId: formatWelfareId(txt) }))} />
                </div>
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="issue-type">{t.issue}</Label>
            <div className="relative">
              <Input
                id="issue-type"
                type="text"
                placeholder={u('placeholderIssue')}
                value={form.issue}
                onChange={(e) => { setForm({ ...form, issue: e.target.value }); classifyIssue(e.target.value) }}
                className="pr-12"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2">
                <VoiceInput speechLang={speechLang} translate onResult={(txt) => { setForm((f) => ({ ...f, issue: txt })); classifyIssue(txt) }} />
              </div>
            </div>
            {aiCat && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs">
                <Sparkles size={13} className={aiCat.new ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'} aria-hidden="true" />
                <span className="text-neutral-500 dark:text-neutral-400">
                  {aiCat.loading ? u('aiAnalysing') : (
                    aiCat.new
                      ? u('aiNewProblem')
                      : u('aiFitsCategory')
                  )}
                  <b className={aiCat.new ? 'text-green-700 dark:text-green-300' : 'text-blue-700 dark:text-blue-300'}>"{aiCat.name}"</b>
                </span>
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="state">{t.state}</Label>
              <Select id="state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value, district: '' })}>
                <option value="">{t.placeholderState}</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="district">{t.districts}</Label>
              <Select id="district" value={form.district} disabled={!form.state} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                <option value="">{t.placeholderDistrict}</option>
                {Array.from(new Set([...(DISTRICTS_BY_STATE[form.state] || []), ...(form.district ? [form.district] : [])])).map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </div>
          </div>

          <div>
            <Button type="button" variant="outline" size="sm" onClick={detectLocation} disabled={locating}>
              <MapPin size={15} className="mr-1.5" aria-hidden="true" />
              {locating ? t.locating : t.useLocation}
            </Button>
            {coords && (
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">{t.locationDetected}: {locationLabel || 'Approximate area'}</p>
            )}
          </div>

          <div>
            <Label htmlFor="grievance-location">{u('grievanceLocation')}</Label>
            <div className="relative">
              <MapPin size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
              <Input id="grievance-location" placeholder={u('grievanceLocationPlaceholder')} value={locationText} onChange={(e) => setLocationText(e.target.value)} className="pl-11" />
            </div>
          </div>

          <div>
            <Label>{u('attachPhoto')}</Label>
            <div className="mt-1">
              {attachment ? (
                <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-white/10 dark:bg-white/5">
                  {attachment.type === 'image' ? (
                    <img src={attachment.data} alt={attachment.name} className="h-16 w-16 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-neutral-100 text-xl dark:bg-white/10">
                      {attachUploading ? '⏳' : '📷'}
                    </div>
                  )}
                  <span className="flex-1 truncate text-sm">{attachUploading ? 'Uploading…' : attachment.name}</span>
                  {!attachUploading && (
                    <button type="button" onClick={() => setAttachment(null)} className="text-neutral-400 hover:text-red-500">✕</button>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCamera(true)}
                    className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-neutral-50 px-4 py-3 text-sm text-neutral-600 transition hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                  >
                    <Camera size={16} aria-hidden="true" /> {u('takePhoto')}
                  </button>
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-3 text-sm text-neutral-500 transition hover:border-neutral-400 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-400">
                    📷 {u('uploadImage')}
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
                  </label>
                </div>
              )}
            </div>
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

          <Button type="submit" size="lg" className="w-full" disabled={submitting || !verified}>
            {submitting ? (
              <><Loader2 size={16} className="mr-2 animate-spin" aria-hidden="true" /> {t.submit}…</>
            ) : (
              <>{t.submit} <ArrowRight size={16} className="ml-2" aria-hidden="true" /></>
            )}
          </Button>
        </motion.form>
      )}
    </AnimatePresence>    </CardContent></Card>

    <section className="mt-6">
      <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">{u('mapTitle')}</h2>
      <IndiaProblemMap
        userLocation={
          coords
            ? { lat: parseFloat(coords.lat), lng: parseFloat(coords.lng), state: form.state, district: form.district }
            : null
        }
      />
    </section>
    <CameraCapture open={showCamera} onCapture={onCameraCapture} onClose={() => setShowCamera(false)} />
    </>
  )
}

export default function DashboardView({ initialTab = 'overview' }) {
  const { u } = useUi()
  const { data: session, status } = useSession()
  const [avatar, setAvatar] = useAvatar()
  const [myGrievances, setMyGrievances] = useState([])
  const { theme, toggleTheme } = useTheme()
  const tab = initialTab

  useEffect(() => {
    try {
      setMyGrievances(JSON.parse(localStorage.getItem('setu-my-grievances') || '[]'))
    } catch { }
  }, [])

  const handleSubmitted = (rec) => {
    setMyGrievances((prev) => {
      const nextArr = [...prev, rec]
      try {
        localStorage.setItem('setu-my-grievances', JSON.stringify(nextArr))
      } catch { }
      return nextArr
    })
  }

  const sessionUser = session?.user
  const user = sessionUser ? { ...sessionUser, image: avatar || sessionUser.image } : null

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-content px-6 py-24 text-center text-sm text-neutral-500">
        Loading…
      </div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-content px-6 py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">{u('dashWelcome')}</h1>
        <p className="mt-2 text-sm text-neutral-500">Please sign in to view your dashboard.</p>
        <Link href="/login" className="mt-6 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-neutral-950">
          Sign in
        </Link>
      </div>
    )
  }

  const baseCount = 0
  const totalCount = baseCount + myGrievances.length

  return (
    <div className="mx-auto max-w-content px-4 sm:px-6">
      <WelcomeHeader user={user} onAvatarChange={setAvatar} />

      {tab === 'overview' && (
        <div className="mt-8 space-y-6">
          <div className="rounded-2xl border border-neutral-200 bg-white/60 p-6 text-sm text-neutral-600 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
            <p className="font-medium text-neutral-800 dark:text-neutral-100">{u('dashWelcome')}</p>
            <p className="mt-1">{u('overviewHint')}</p>
          </div>
          <Achievements count={totalCount} />
        </div>
      )}

      {tab !== 'overview' && tab !== 'settings' && (
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="mt-8"
        >
          {tab === 'problem' && <GrievancePortal user={user} onSubmitted={handleSubmitted} />}
          {tab === 'suggestions' && (
            <div className="mx-auto max-w-2xl">
              <SuggestionPortal />
            </div>
          )}
          {tab === 'peer' && <PeerConnect userName={user.name} userId={session?.user?.id} />}
          {tab === 'achievements' && <Achievements count={totalCount} />}
        </motion.div>
      )}

      {tab === 'settings' && (
        <div className="mx-auto mt-8 max-w-2xl">
          <h2 className="mb-4 text-xl font-semibold tracking-tight">{u('navSettings')}</h2>
          <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white/60 p-6 dark:border-white/10 dark:bg-white/5">
            <div>
              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">{u('settingsLang')}</p>
              <div className="mt-2">
                <LanguageSwitcher />
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-neutral-200 pt-4 dark:border-white/10">
              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">{u('settingsTheme')}</p>
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-full border border-neutral-200 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-950/[0.04] dark:border-white/10 dark:hover:bg-white/10"
              >
                {theme === 'dark' ? u('themeModeDark') : u('themeModeLight')}
              </button>
            </div>
            {user && (
              <div className="border-t border-neutral-200 pt-4 dark:border-white/10">
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">{u('settingsAccount')}</p>
                <p className="mt-1 text-sm text-neutral-500">{user.name}</p>
                <p className="text-sm text-neutral-500">{user.email}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
