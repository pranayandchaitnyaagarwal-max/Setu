'use client'

import { useState } from 'react'
import { CheckCircle2, Send, Star } from 'lucide-react'
import { useUi } from '@/lib/ui'
import { moderate } from '@/lib/moderate'

const CATEGORIES = [
  { id: 'General', label: 'General' },
  { id: 'Grievance & Reports', label: 'Grievance & Reports' },
  { id: 'Peer Connect', label: 'Peer Connect' },
  { id: 'Aadhaar Verification', label: 'Aadhaar Verification' },
  { id: 'Welfare Schemes', label: 'Welfare Schemes' },
  { id: 'Translations', label: 'Translations' },
  { id: 'Accessibility', label: 'Accessibility' },
  { id: 'Bug / Something broke', label: 'Bug / Something broke' },
]

export default function FeedbackForm() {
  const { u } = useUi()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [category, setCategory] = useState('')
  const [rating, setRating] = useState(0)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  function submit(e) {
    e.preventDefault()
    if (!name.trim() || !message.trim()) {
      setError(u('feedbackRequired'))
      return
    }
    if (!moderate(name).ok || !moderate(message).ok) {
      setError(u('feedbackModerated'))
      return
    }
    setSubmitting(true)
    setError('')
    fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, category, rating: rating || null, message }),
    }).then(async (res) => {
      if (res.ok) {
        setDone(true)
      } else {
        let msg = u('feedbackModerated')
        try { const data = await res.json(); if (data?.error) msg = data.error } catch { }
        setError(msg)
      }
    }).catch(() => setError(u('feedbackModerated')))
      .finally(() => setSubmitting(false))
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center dark:border-emerald-500/20 dark:bg-emerald-500/10">
        <CheckCircle2 size={40} className="mx-auto text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
        <h2 className="mt-4 text-2xl font-bold">{u('feedbackSuccessTitle')}</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{u('feedbackSuccessBody')}</p>
        <button
          type="button"
          onClick={() => { setDone(false); setName(''); setEmail(''); setCategory(''); setRating(0); setMessage('') }}
          className="mt-6 rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-semibold transition hover:bg-neutral-100 dark:border-white/15 dark:hover:bg-white/10"
        >
          {u('feedbackAnother')}
        </button>
      </div>
    )
  }

  const field = 'w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5'

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fb-name" className="mb-1.5 block text-sm font-medium">{u('feedbackName')}</label>
          <input
            id="fb-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={u('feedbackNamePlaceholder')}
            maxLength={80}
            required
            className={field}
          />
        </div>
        <div>
          <label htmlFor="fb-email" className="mb-1.5 block text-sm font-medium">{u('feedbackEmail')}</label>
          <input
            id="fb-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={u('feedbackEmailPlaceholder')}
            maxLength={160}
            className={field}
          />
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium">{u('feedbackRating')}</span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} star`}
              onClick={() => setRating(n)}
              className="p-1 transition hover:scale-110"
            >
              <Star size={24} className={n <= rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300 dark:text-neutral-600'} />
            </button>
          ))}
          {rating > 0 && <span className="ml-2 text-sm text-neutral-500">{rating}/5</span>}
        </div>
      </div>

      <div>
        <label htmlFor="fb-category" className="mb-1.5 block text-sm font-medium">{u('feedbackCategory')}</label>
        <select
          id="fb-category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={field}
        >
          <option value="">—</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="fb-message" className="mb-1.5 block text-sm font-medium">{u('feedbackMessage')}</label>
        <textarea
          id="fb-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={u('feedbackMessagePlaceholder')}
          rows={5}
          maxLength={5000}
          required
          className={`${field} resize-y`}
        />
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
      >
        <Send size={15} />
        {submitting ? u('feedbackSending') : u('feedbackSubmit')}
      </button>
    </form>
  )
}