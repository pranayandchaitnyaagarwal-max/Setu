'use client'

import { useState, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { Lightbulb, CheckCircle2, Send, MapPin, ShieldCheck, Camera } from 'lucide-react'
import { useUi } from '@/lib/ui'
import { INDIAN_STATES, DISTRICTS_BY_STATE, countryCodeFromGeo, isPointInIndia, NOT_IN_INDIA_MSG } from '@/lib/india'
import VoiceInput from '@/components/VoiceInput'
import CameraCapture from '@/components/CameraCapture'
import { moderate } from '@/lib/moderate'
import { SMALL_FILE_MAX, uploadLargeFile } from '@/lib/largeUpload'
import Link from 'next/link'

export default function SuggestionPortal() {
  const { u, speechLang } = useUi()
  const { data: session } = useSession()
  const verified = !!session?.user?.isAadhaarVerified
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [district, setDistrict] = useState('')
  const [state, setState] = useState('')
  const [locating, setLocating] = useState(false)
  const [ref, setRef] = useState(null)
  const [attachment, setAttachment] = useState(null)
  const [showCamera, setShowCamera] = useState(false)
  const [locationText, setLocationText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fileRef = useRef(null)

  const detectLocation = () => {
    if (!navigator.geolocation) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          )
          const data = await res.json()
          const cc = countryCodeFromGeo(data)
          if (cc && cc !== 'IN') {
            setLocationText(NOT_IN_INDIA_MSG)
            setLocating(false)
            return
          }
          const stateRaw = data.principalSubdivision
          const matchedState =
            INDIAN_STATES.find((s) => s === stateRaw) ||
            INDIAN_STATES.find((s) => stateRaw && (stateRaw.includes(s) || s.includes(stateRaw)))
          if (matchedState) {
            const admin = data.localityInfo?.administrative || []
            const districtFromAdmin =
              admin.find((a) => /district|county/i.test(a.description))?.name ||
              admin.find((a) => a.description === 'city')?.name ||
              data.city ||
              data.locality
            const districts = DISTRICTS_BY_STATE[matchedState] || []
            const norm = (x) => (x || '').trim().toLowerCase()
            const matchedDistrict =
              (districtFromAdmin && districts.find((d) => norm(d) === norm(districtFromAdmin))) ||
              districtFromAdmin ||
              ''
            setState(matchedState)
            setDistrict(matchedDistrict)
          }
        } catch { }
        setLocating(false)
      },
      () => setLocating(false)
    )
  }

  function submit(e) {
    e.preventDefault()
    if (!verified) return
    if (!name.trim() || !text.trim()) return
    if (attachment?.type === 'uploading' || attachment?.type === 'tooLarge' || attachment?.type === 'notImage') return
    if (!moderate(name).ok || !moderate(text).ok) {
      setRef('BLOCKED')
      return
    }
    setSubmitting(true)
    const id = 'SGG-' + Math.random().toString(36).slice(2, 8).toUpperCase()
    fetch('/api/suggestions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name, text, district, state,
        attachment: attachment?.type === 'image' ? JSON.stringify(attachment) : null,
        attachmentId: attachment?.type === 'staged' ? attachment.attachmentId : null,
        location: locationText || null,
      }),
    }).then(async (res) => {
      if (res.ok) {
        setRef(id)
      } else {
        try {
          const data = await res.json()
          setRef(data?.error ? 'ERROR:' + data.error : id)
        } catch { setRef(id) }
      }
    }).catch(() => setRef('ERROR:' + u('suggestSomethingWrong')))
      .finally(() => setSubmitting(false))
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 1073741824) { setAttachment({ type: 'tooLarge', name: file.name }); return }
    if (!file.type.startsWith('image/')) { setAttachment({ type: 'notImage', name: file.name }); return }
    if (file.size > SMALL_FILE_MAX) {
      setAttachment({ type: 'uploading', name: file.name })
      setSubmitting(true)
      try {
        const attachmentId = await uploadLargeFile(file)
        setAttachment({ type: 'staged', name: file.name, attachmentId })
      } catch {
        setAttachment(null)
      } finally {
        setSubmitting(false)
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

  const field =
    'w-full rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm outline-none transition-colors focus:border-neutral-400 dark:border-white/10 dark:bg-neutral-950 dark:text-white'

  return (
    <div className="flex h-full flex-col rounded-3xl border border-neutral-100 bg-white p-6 shadow-card dark:border-white/10 dark:bg-neutral-900">
      <div className="flex items-center gap-3">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-950 text-white">
          <Lightbulb size={20} strokeWidth={1.75} />
        </div>
        <div>
          <h3 className="text-lg font-semibold tracking-tight">{u('suggestionPortalTitle')}</h3>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {u('suggestionPortalDesc')}
          </p>
        </div>
      </div>

      {ref ? (
        ref === 'BLOCKED' ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-amber-500/10 p-4 text-amber-700 dark:text-amber-300">
            <ShieldCheck size={20} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{u('suggestBlockedTitle')}</p>
              <p className="text-sm">
                {u('suggestBlockedDesc')}
              </p>
            </div>
          </div>
        ) : ref.indexOf('ERROR:') === 0 ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-red-500/10 p-4 text-red-700 dark:text-red-300">
            <ShieldCheck size={20} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{u('suggestErrorTitle')}</p>
              <p className="text-sm">{ref.slice(6)}</p>
              <button type="button" onClick={() => setRef(null)} className="mt-1 text-sm font-semibold underline">
                {u('suggestErrorTryAgain')}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{u('suggestSuccessTitle')}</p>
              <p className="text-sm">
                {u('suggestSuccessDesc').replace('{ref}', ref)}
              </p>
            </div>
          </div>
        )
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          {!verified && (
            <div className="flex items-start gap-3 rounded-2xl bg-amber-500/10 p-4 text-amber-700 dark:text-amber-300">
              <ShieldCheck size={18} className="mt-0.5 shrink-0" />
              <div className="text-sm">
                <p className="font-medium">{u('verifyGateTitle')}</p>
                <p>{u('verifyGateDesc')}</p>
                <Link href="/verify" className="mt-1 inline-block font-semibold underline">{u('verifyGateBtn')}</Link>
              </div>
            </div>
          )}

          <div className="relative">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder={u('suggestNamePlaceholder')}
              className={`${field} pr-12`}
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              <VoiceInput speechLang={speechLang} translate onResult={(txt) => setName(txt)} />
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={detectLocation}
              disabled={locating}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 dark:border-white/10 dark:text-neutral-200 dark:hover:bg-white/5"
            >
              <MapPin size={15} aria-hidden="true" />
              {locating ? u('suggestLocating') : u('suggestFindLocation')}
            </button>
            {(district || state) && (
              <span className="ml-3 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 dark:bg-white/10 dark:text-neutral-200">
                <MapPin size={12} aria-hidden="true" />
                {[district, state].filter(Boolean).join(', ')}
                <button
                  type="button"
                  onClick={() => { setDistrict(''); setState('') }}
                  className="ml-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                  aria-label="Clear location"
                >
                  ×
                </button>
              </span>
            )}
          </div>

          <div className="relative">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              placeholder={u('suggestTextPlaceholder')}
              rows={3}
              className={`${field} pr-12`}
            />
            <div className="absolute right-2 top-2">
              <VoiceInput speechLang={speechLang} onResult={(txt) => setText((prev) => (prev ? prev + ' ' + txt : txt))} />
            </div>
          </div>

          <div>
            <input
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
              placeholder={u('suggestLocationPlaceholder')}
              className={field}
            />
          </div>

          <div>
            {attachment ? (
              <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-white/10 dark:bg-white/5">
                {attachment.type === 'image' ? (
                  <img src={attachment.data} alt={attachment.name} className="h-16 w-16 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-neutral-100 text-xl dark:bg-white/10">
                    {attachment.type === 'uploading' ? '⏳' : attachment.type === 'tooLarge' ? '📵' : attachment.type === 'notImage' ? '🚫' : '📷'}
                  </div>
                )}
                <span className="flex-1 truncate text-sm">
                  {attachment.name}
                  {attachment.type === 'tooLarge' ? ' — ' + u('fileTooLarge') : attachment.type === 'notImage' ? ' — ' + u('onlyImages') : ''}
                </span>
                {attachment.type !== 'uploading' && (
                  <button type="button" onClick={() => setAttachment(null)} className="text-neutral-400 hover:text-red-500">✕</button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowCamera(true)}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-300 bg-neutral-50 px-4 py-3 text-sm text-neutral-600 transition hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/10"
                >
                  <Camera size={16} aria-hidden="true" /> {u('takePhoto')}
                </button>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-3 text-sm text-neutral-500 transition hover:border-neutral-400 hover:bg-neutral-100 dark:border-white/15 dark:bg-white/5 dark:text-neutral-400">
                  📷 {u('suggestAttachPhoto')}
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
                </label>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!verified}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 px-7 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            <Send size={16} strokeWidth={2} />
            {u('suggestSubmit')}
          </button>
        </form>
      )}
      <CameraCapture open={showCamera} onCapture={onCameraCapture} onClose={() => setShowCamera(false)} />
    </div>
  )
}
