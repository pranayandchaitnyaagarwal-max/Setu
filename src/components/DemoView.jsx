'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BadgeCheck,
  CheckCircle2,
  CheckCheck,
  FileText,
  House,
  Landmark,
  LayoutDashboard,
  Lightbulb,
  MapPin,
  MessagesSquare,
  Paperclip,
  Plus,
  Send,
  ShieldCheck,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  User,
  UserPlus,
  X,
  Hash,
  Link2,
  Bot,
  Clock3,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useUi } from '@/lib/ui'
import SahayakChat from '@/components/SahayakChat'
import VoiceInput from '@/components/VoiceInput'
import Hero from '@/components/Hero'
import WhySetu from '@/components/WhySetu'
import SchemeLinks from '@/components/SchemeLinks'
import BentoGrid from '@/components/BentoGrid'
import PolicyCaseStudies from '@/components/PolicyCaseStudies'
import Oversight from '@/components/Oversight'

/* ------------------------------------------------------------------ */
/* India-only helpers (mirror of the real validation for the demo UI)  */
/* ------------------------------------------------------------------ */
const INDIA_BOUNDS = { minLat: 6.0, maxLat: 35.6, minLng: 68.0, maxLng: 97.5 }
const NOT_IN_INDIA_MSG = 'This location is not in India. For now, Sabka Adhikar only accepts locations within India.'
function inIndiaBounds(lat, lng) {
  const la = Number(lat), ln = Number(lng)
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return false
  return la >= INDIA_BOUNDS.minLat && la <= INDIA_BOUNDS.maxLat && ln >= INDIA_BOUNDS.minLng && ln <= INDIA_BOUNDS.maxLng
}

const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function timeAgo(ms) {
  const s = Math.floor((Date.now() - ms) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return Math.floor(s / 60) + 'm ago'
  if (s < 86400) return Math.floor(s / 3600) + 'h ago'
  return Math.floor(s / 86400) + 'd ago'
}

function Avatar({ name, className = 'h-9 w-9 text-xs' }) {
  const color = 'hsl(' + (String(name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 360) + ' 65% 55%)'
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${className}`} style={{ backgroundColor: color }}>
      {String(name || '?').charAt(0).toUpperCase()}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Demo AI categoriser (keyword fallback, client-side)                 */
/* ------------------------------------------------------------------ */
const DEMO_KEYWORDS = [
  { key: 'Pension Delayed', words: ['pension', 'retirement', 'old age'] },
  { key: 'Ration / PDS', words: ['ration', 'pds', 'food', 'grain'] },
  { key: 'Aadhaar / Document', words: ['aadhaar', 'document', 'pan'] },
  { key: 'Water Supply', words: ['water', 'pipeline', 'tap'] },
  { key: 'Roads & Infrastructure', words: ['road', 'pothole', 'street light'] },
  { key: 'Electricity', words: ['electricity', 'power', 'billing'] },
  { key: 'Health Services', words: ['health', 'hospital', 'clinic', 'ayushman'] },
  { key: 'Education / School', words: ['school', 'teacher', 'midday', 'student'] },
  { key: 'WiFi / Internet', words: ['wifi', 'internet', 'tower', 'network'] },
  { key: 'Sanitation', words: ['toilet', 'garbage', 'sewage', 'waste'] },
  { key: 'Employment / Wage', words: ['job', 'wage', 'mgnrega', 'work'] },
  { key: 'Housing', words: ['house', 'housing', 'pmay', 'home'] },
  { key: 'Subsidy / Benefit', words: ['subsidy', 'benefit', 'transfer', 'dbt'] },
]
function demoClassify(issue) {
  const t = String(issue || '').toLowerCase()
  if (!t.trim()) return null
  const hit = DEMO_KEYWORDS.find((k) => k.words.some((w) => t.includes(w)))
  return hit ? hit.key : 'New Problem'
}

/* ------------------------------------------------------------------ */
/* Sample data                                                         */
/* ------------------------------------------------------------------ */
const SAMPLE_COMMUNITIES = [
  { key: 'pension-delayed', name: 'Pension Delayed', createdBy: 'Demo Citizen', members: 14 },
  { key: 'water-supply', name: 'Water Supply', createdBy: 'Demo Citizen', members: 9 },
  { key: 'roads', name: 'Roads & Infrastructure', createdBy: 'A. Mehta', members: 23 },
]

const SAMPLE_MESSAGES = {
  'pension-delayed': [
    { id: 'm1', name: 'Demo Citizen', at: Date.now() - 1000 * 60 * 30, message: 'Hi everyone 👋 I started this community so we can track pension delay issues together.' },
    { id: 'm2', name: 'R. Sharma', at: Date.now() - 1000 * 60 * 20, message: 'My pension is delayed by 2 months too. Great to have a place to discuss this.' },
    { id: 'm3', name: 'K. Devi', at: Date.now() - 1000 * 60 * 14, message: 'Reported mine today on the Dashboard. AI filed it under "Pension Delayed".' },
    { id: 'm4', name: 'Demo Citizen', at: Date.now() - 1000 * 60 * 5, message: 'Tip: sharing your district helps authorities see the cluster of affected citizens.' },
  ],
  'water-supply': [
    { id: 'm5', name: 'A. Patel', at: Date.now() - 1000 * 60 * 40, message: 'No water in our lane for 3 days now. Anyone else facing this?' },
    { id: 'm6', name: 'Demo Citizen', at: Date.now() - 1000 * 60 * 12, message: 'Yes, same here. Let’s share locations so the authorities see the cluster.' },
  ],
  'roads': [
    { id: 'm7', name: 'K. Nair', at: Date.now() - 1000 * 60 * 55, message: 'Big pothole near the bus stop, dangerous at night.' },
    { id: 'm8', name: 'A. Mehta', at: Date.now() - 1000 * 60 * 18, message: 'Same stretch has no street lights. Combined report is stronger.' },
  ],
}

const SAMPLE_ACHIEVEMENTS = [
  { title: 'First Step', desc: 'Verified your identity', unlocked: true },
  { title: 'Voice of Citizen', desc: 'Reported your first grievance', unlocked: true },
  { title: 'Community Builder', desc: 'Started a community', unlocked: true },
  { title: 'Eagle Eye', desc: 'Shared a precise location', unlocked: true },
  { title: '10 Reports', desc: 'Reported 10 issues', unlocked: false },
  { title: 'Helper', desc: 'Helped a fellow citizen', unlocked: false },
]

const SAMPLE_SUGGESTIONS = [
  { title: 'Add street-light GPS tagging', votes: 42, status: 'Under review' },
  { title: 'Hindi voice input for reports', votes: 37, status: 'Planned' },
  { title: 'Nearest government office finder', votes: 29, status: 'New' },
]

const SAMPLE_POLICIES = [
  { title: 'PM-KISAN', tag: 'Agriculture', desc: 'Direct income support of ₹6,000/year to farmers.', eligibility: 'All land-holding farmer families', steps: 'Aadhaar-linked bank account → self-declaration on portal' },
  { title: 'PM Awas Yojana', tag: 'Housing', desc: 'Affordable housing, interest subsidy on home loans.', eligibility: 'Households with no pucca house', steps: 'Aadhaar + income proof → gram sabha resolution' },
  { title: 'Ayushman Bharat', tag: 'Health', desc: 'Health cover up to ₹5 lakh per family per year.', eligibility: 'SECC-listed families', steps: 'Check SECC list → eligible members get golden card' },
  { title: 'MGNREGA', tag: 'Employment', desc: '100 days of guaranteed wage employment per rural household.', eligibility: 'Adult rural household members', steps: 'Job card → work demand → wage payment within 15 days' },
  { title: 'Old Age Pension', tag: 'Pension', desc: 'Monthly pension for senior citizens (NSAP).', eligibility: '65+, BPL household', steps: 'Affidavit + proof of age → pension from date of application' },
  { title: 'Ration Card / PDS', tag: 'Food', desc: 'Subsidised foodgrains through fair price shops.', eligibility: 'NFSA-listed households', steps: 'Aadhaar seeding → updated beneficiary list' },
]

const SAMPLE_REPORTS = [
  { id: '#G-48217B', category: 'Pension Delayed', date: '2 days ago', status: 'Under review', community: true },
  { id: '#G-11804K', category: 'Water Supply', date: '5 days ago', status: 'Acknowledged', community: true },
  { id: '#G-90321P', category: 'Road / Street Light', date: '2 weeks ago', status: 'Resolved', community: true },
  { id: '#G-73902M', category: 'Healthcare Access', date: '1 month ago', status: 'Resolved', community: false },
]

const NAV = [
  { tab: 'overview', label: 'Home', icon: House },
  { tab: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { tab: 'report', label: 'Report', icon: FileText },
  { tab: 'peer', label: 'Peer Connect', icon: MessagesSquare },
  { tab: 'verify', label: 'Verify Aadhaar', icon: BadgeCheck },
  { tab: 'schemes', label: 'Schemes', icon: Landmark },
  { tab: 'suggestions', label: 'Suggestions', icon: Lightbulb },
  { tab: 'progress', label: 'Achievements', icon: Trophy },
  { tab: 'settings', label: 'Settings', icon: Settings },
]

const TAB_FROM_PATH = [
  ['/dashboard', 'dashboard'],
  ['/verify', 'verify'],
  ['/communities', 'peer'],
  ['/grievance', 'report'],
  ['/scheme', 'schemes'],
  ['/login', 'dashboard'],
]

/* ================================================================== */
/* Dashboard                                                           */
/* ================================================================== */
function DashboardPage({ goTo }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Reports filed', value: '4' },
          { label: 'Resolved', value: '2' },
          { label: 'Communities', value: '3' },
          { label: 'Badges earned', value: '4' },
        ].map((s) => (
          <Card key={s.label} className="shadow-card">
            <CardContent className="p-5">
              <p className="text-3xl font-bold tabular-nums">{s.value}</p>
              <p className="text-xs font-medium text-neutral-500">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">Your reports</h3>
            <button type="button" onClick={() => goTo('report')} className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-300">Report new</button>
          </div>
          <div className="mt-4 space-y-2">
            {SAMPLE_REPORTS.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 px-4 py-3 dark:border-white/10">
                <div>
                  <p className="text-sm font-semibold tabular-nums">{r.id} <span className="ml-1 font-normal text-neutral-400">· {r.category}</span></p>
                  <p className="text-xs text-neutral-500">{r.date}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${r.community ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300' : 'bg-neutral-100 text-neutral-500'}`}>{r.community ? 'Community linked' : 'Individual'}</span>
                  <span className="rounded-full bg-neutral-950 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-white dark:bg-white dark:text-neutral-950">{r.status}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { title: 'Report a problem', desc: 'AI categorises it and links a community', tab: 'report', icon: FileText },
          { title: 'Join Peer Connect', desc: 'Communities + Sahayak AI assistant', tab: 'peer', icon: MessagesSquare },
          { title: 'Verify identity', desc: 'Upload your offline e-KYC XML', tab: 'verify', icon: BadgeCheck },
        ].map((a) => (
          <Button key={a.title} variant="outline" onClick={() => goTo(a.tab)} className="h-auto flex-col items-start gap-2 p-4 text-left">
            <a.icon size={18} className="text-blue-600 dark:text-blue-300" />
            <span className="text-sm font-semibold">{a.title}</span>
            <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">{a.desc}</span>
          </Button>
        ))}
      </div>
    </div>
  )
}

/* ================================================================== */
/* Report a grievance                                                  */
/* ================================================================== */
function ReportPage({ delivered }) {
  const [name, setName] = useState('Demo Citizen')
  const [welfareId, setWelfareId] = useState('')
  const [issue, setIssue] = useState('')
  const [locationText, setLocationText] = useState('')
  const [aiCat, setAiCat] = useState(null)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(null)

  const aiCatMemo = useMemo(() => demoClassify(issue), [issue])

  const submit = (e) => {
    e.preventDefault()
    setError('')
    if (!name.trim() || !issue.trim()) { setError('Please enter your name and your problem (Welfare ID is optional).'); return }
    const cat = aiCatMemo || 'General'
    setSubmitted({
      id: `#G-${Math.floor(10000 + Math.random() * 90000)}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`,
      category: cat,
      isNew: cat === 'New Problem' || cat === 'General',
    })
  }

  const reset = () => { setSubmitted(null); setIssue(''); setWelfareId(''); setLocationText('') }

  return (
    <div className="space-y-6">
      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white"><ShieldCheck size={18} /></span>
            <div>
              <h3 className="text-base font-bold">Report a Grievance</h3>
              <p className="text-xs text-neutral-500">Type any problem — AI categorises it and links a community.</p>
            </div>
          </div>

          {submitted ? (
            <div className="mt-6 flex flex-col items-center py-6 text-center">
              <CheckCircle2 size={44} className="text-green-600 dark:text-green-400" />
              <h4 className="mt-3 text-lg font-semibold">Grievance logged!</h4>
              <p className="mt-1 rounded-2xl bg-neutral-50 px-4 py-2 text-sm font-semibold dark:bg-white/5">Tracking ID: <span className="tabular-nums">{submitted.id}</span></p>
              <p className="mt-2 text-sm text-neutral-500">AI categorised this under: <b>{submitted.category}</b></p>
              <p className="mt-2 rounded-xl bg-blue-500/10 px-4 py-2 text-sm text-blue-700 dark:text-blue-300">
                {submitted.isNew ? <>You started the community &quot;{submitted.category}&quot;. You&apos;re the admin!</> : <>You joined the community &quot;{submitted.category}&quot;.</>}
              </p>
              <div className="mt-5 flex gap-2">
                <Button variant="outline" size="sm" onClick={reset}>Report another</Button>
                <Button size="sm" onClick={() => delivered(submitted.category)}>Open community chat</Button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-neutral-500">Full Name</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-neutral-200 bg-white px-9 py-2.5 text-sm outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-neutral-500">Welfare ID <span className="font-normal text-neutral-400">(optional)</span></label>
                  <input value={welfareId} onChange={(e) => setWelfareId(e.target.value.replace(/[^\d]/g, '').slice(0, 8).replace(/(\d{4})(?=\d)/g, '$1-'))} placeholder="WELF-____-____" className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-500">Your problem</label>
                <textarea value={issue} onChange={(e) => setIssue(e.target.value)} rows={3} placeholder='e.g. "My pension payment is delayed for 3 months"' className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5" />
                {aiCatMemo && <p className="mt-1.5 flex items-center gap-1.5 text-xs text-neutral-500"><Sparkles size={13} className="text-blue-500" /> AI categorises this as: <b>{aiCatMemo}</b></p>}
              </div>
              <div>
                <label className="text-xs font-medium text-neutral-500">Location <span className="font-normal text-neutral-400">(India only)</span></label>
                <input value={locationText} onChange={(e) => setLocationText(e.target.value)} placeholder="District, State — must be within India" className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5" />
              </div>
              {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">{error}</p>}
              <Button type="submit" size="lg" className="w-full">Submit grievance</Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">Your recent reports</h3>
            <span className="rounded-full bg-green-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-green-700 dark:text-green-300">dashboards · updates at every stage</span>
          </div>
          <div className="mt-4 space-y-2">
            {SAMPLE_REPORTS.slice(0, 3).map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 px-4 py-3 dark:border-white/10">
                <div>
                  <p className="text-sm font-semibold tabular-nums">{r.id}</p>
                  <p className="text-xs text-neutral-500">{r.category} · {r.date}</p>
                </div>
                <span className="rounded-full bg-neutral-950 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-white dark:bg-white dark:text-neutral-950">{r.status}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/* ================================================================== */
/* Peer Connect (WhatsApp-style)                                       */
/* ================================================================== */
function PeerPage() {
  const SAHAYAK_KEY = '__sahayak__'
  const { u, speechLang } = useUi()
  const [groups, setGroups] = useState(SAMPLE_COMMUNITIES)
  const [selected, setSelected] = useState('pension-delayed')
  const [messages, setMessages] = useState(SAMPLE_MESSAGES)
  const [myName, setMyName] = useState('Demo Citizen')
  const [draft, setDraft] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [newGroup, setNewGroup] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmails, setInviteEmails] = useState('')
  const [inviteMsg, setInviteMsg] = useState('')
  const [pendingAttach, setPendingAttach] = useState(null)
  const [notice, setNotice] = useState('')

  const group = groups.find((g) => g.key === selected)
  const myMsgs = messages[selected] || []
  const isAdmin = myName === group?.createdBy

  const send = (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    const list = messages[selected] || []
    setMessages({ ...messages, [selected]: [...list, { id: 'msg-' + Date.now(), name: myName, at: Date.now(), message: draft }] })
    setDraft('')
  }

  const del = (id) => {
    setMessages({ ...messages, [selected]: (messages[selected] || []).filter((m) => m.id !== id) })
  }

  const create = (e) => {
    e.preventDefault()
    if (!newGroup.trim()) return
    const key = 'g' + Date.now()
    setGroups([...groups, { key, name: newGroup, createdBy: myName, members: 1 }])
    setSelected(key)
    setMessages({ ...messages, [key]: [] })
    setNewGroup('')
    setShowCreate(false)
  }

  const shareDemoLoc = () => {
    const list = messages[selected] || []
    setMessages({ ...messages, [selected]: [...list, { id: 'msg-' + Date.now(), name: myName, at: Date.now(), message: `📍 New Delhi, Delhi, India\nExact location: 28.613939, 77.209023\nMap: https://www.google.com/maps?q=28.613939,77.209023` }] })
    setNotice('Location shared (exact coordinates + map link)')
    setTimeout(() => setNotice(''), 3000)
  }

  const invitation = () => {
    if (!inviteEmails.trim()) { setInviteMsg('Enter at least one email address.'); return }
    setInviteMsg(`Invitation sent to ${inviteEmails.split(/[\s,;]+/).filter(Boolean).length} email(s).`)
    setInviteEmails('')
  }

  return (
    <Card className="overflow-hidden shadow-card">
      <CardContent className="p-0">
        <div className="flex h-[600px] flex-col lg:flex-row">
          <aside className="flex w-full shrink-0 flex-col border-b border-neutral-200 bg-neutral-50 dark:border-white/10 dark:bg-neutral-900/50 lg:w-60 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-white/10">
              <span className="text-sm font-semibold">Communities</span>
              <button type="button" onClick={() => setShowCreate(true)} aria-label="New community" className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-500 dark:border-white/15 dark:text-neutral-300"><Plus size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-2 py-3">
              <div className="mb-2 space-y-1">
                <button
                  type="button"
                  onClick={() => setSelected(SAHAYAK_KEY)}
                  className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition ${
                    selected === SAHAYAK_KEY
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      : 'text-neutral-700 hover:bg-white dark:text-neutral-300 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                    <Bot size={15} />
                  </span>
                  <span className="flex-1 truncate">{u('peerSahayak')}</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${selected === SAHAYAK_KEY ? 'bg-white/20 text-white' : 'bg-blue-500/15 text-blue-600 dark:text-blue-300'}`}>AI</span>
                </button>
              </div>
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-neutral-400">Your communities</p>
              {groups.map((g) => {
                const active = selected === g.key
                const mine = g.createdBy === myName
                const last = (messages[g.key] || []).slice(-1)[0]
                return (
                  <button key={g.key} type="button" onClick={() => setSelected(g.key)} className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition ${active ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950' : 'text-neutral-700 hover:bg-white dark:text-neutral-300 dark:hover:bg-white/10'}`}>
                    <Avatar name={g.name} className="h-8 w-8 text-[11px]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{g.name}</span>
                      <span className={`block truncate text-[11px] ${active ? 'text-white/60 dark:text-neutral-500' : 'text-neutral-400'}`}>{last ? last.message : 'No messages yet'}</span>
                    </span>
                    {mine && <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">Admin</span>}
                  </button>
                )
              })}
            </div>
          </aside>

          <section className="flex min-w-0 flex-1 flex-col">
            <header className="flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3 dark:border-white/10">
              <div className="flex min-w-0 items-center gap-3">
                {selected === SAHAYAK_KEY ? <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white"><Bot size={17} /></span> : <Avatar name={group?.name} className="h-9 w-9 text-xs" />}
                <div className="min-w-0">
                  <p className="flex items-center gap-2 truncate text-sm font-semibold">
                    {selected === SAHAYAK_KEY ? u('peerSahayak') : group?.name}
                    {selected !== SAHAYAK_KEY && isAdmin && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">Admin</span>}
                  </p>
                  <p className="truncate text-[11px] text-neutral-400">
                    {selected === SAHAYAK_KEY ? 'Sabka Adhikar AI assistant' : `${group?.members} members · ${(messages[selected] || []).length} messages`}
                  </p>
                </div>
              </div>
              {selected !== SAHAYAK_KEY && (
                <button type="button" onClick={() => setInviteOpen(true)} className="flex shrink-0 items-center gap-1.5 rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-medium hover:bg-neutral-100 dark:border-white/15 dark:hover:bg-white/10"><UserPlus size={14} /> Invite</button>
              )}
            </header>

            {selected === SAHAYAK_KEY ? (
              <div className="min-h-0 flex-1">
                <SahayakChat />
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto bg-[#efeae2]/60 px-4 py-4 dark:bg-neutral-950/60">
                  {notice && <p className="rounded-lg bg-green-500/10 px-3 py-2 text-xs font-medium text-green-700 dark:text-green-300">{notice}</p>}
                  {myMsgs.length === 0 && <p className="pt-10 text-center text-sm text-neutral-400">No messages yet — send the first one!</p>}
                  {myMsgs.map((m) => {
                    const own = m.name === myName
                    return (
                      <div key={m.id} className={`flex flex-col ${own ? 'items-end' : 'items-start'}`}>
                        <div className={`flex max-w-[75%] gap-2 ${own ? 'flex-row-reverse' : ''}`} style={{ alignItems: 'flex-end' }}>
                          {!own && <Avatar name={m.name} className="h-8 w-8 text-[11px]" />}
                          <div className={own ? 'flex flex-col items-end' : 'flex flex-col items-start'}>
                            {!own && (
                              <div className="mb-0.5 flex items-center gap-1.5">
                                <span className="text-[13px] font-bold" style={{ color: 'hsl(' + (String(m.name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 360) + ' 65% 45%)' }}>{m.name}</span>
                                {m.name === group?.createdBy && <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">Admin</span>}
                              </div>
                            )}
                            <div className={`rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap break-words shadow-sm ${
                              own
                                ? 'rounded-br-sm bg-[#d9fdd3] text-neutral-900 dark:bg-emerald-600/40 dark:text-neutral-50'
                                : 'rounded-bl-sm border border-neutral-200/80 bg-white text-neutral-800 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-100'
                            }`}>
                              {m.message}
                              <span className={`mt-1 flex items-center gap-1 text-[10px] ${own ? 'justify-end text-neutral-500' : 'justify-start text-neutral-400'}`}>
                                {clock(m.at)}
                                {own && <CheckCheck size={13} className="text-sky-500" />}
                              </span>
                            </div>
                            <div className={`mt-0.5 flex items-center gap-2 text-[10px] text-neutral-400 ${own ? 'justify-end' : 'justify-start'}`}>
                              <span className="flex items-center gap-0.5"><Clock3 size={10} /> {timeAgo(m.at)}</span>
                              {(m.name === myName || isAdmin) && (
                                <button type="button" onClick={() => del(m.id)} className="inline-flex items-center gap-0.5 hover:text-red-500"><Trash2 size={10} /> Delete</button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="border-t border-neutral-200 bg-neutral-50 p-3 dark:border-white/10 dark:bg-neutral-900/50">
                  {pendingAttach && (
                    <div className="mb-2 flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-2 text-xs dark:bg-white/10">
                      <Paperclip size={14} /> <span className="flex-1 truncate">{pendingAttach.name}</span>
                      <button type="button" onClick={() => setPendingAttach(null)} aria-label="Remove"><X size={14} /></button>
                    </div>
                  )}
                  <form onSubmit={send} className="flex items-end gap-2">
                    <label className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-neutral-200 text-neutral-500 dark:border-white/15 dark:text-neutral-300" title="Attach an image (demo)">
                      <Paperclip size={16} />
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setPendingAttach({ name: f.name }); e.target.value = '' }} />
                    </label>
                    <button type="button" onClick={shareDemoLoc} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 dark:border-white/15 dark:text-neutral-300" title="Share location (India validated)"><MapPin size={16} /></button>
                    <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message…" className="flex-1 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5" />
                    <VoiceInput speechLang={speechLang} onResult={(txt) => setDraft((prev) => (prev ? prev + ' ' : '') + txt)} />
                    <Button type="submit" size="sm" className="shrink-0"><Send size={14} className="mr-1" /> Send</Button>
                  </form>
                  <div className="mt-2 flex items-center gap-2">
                    <input value={myName} onChange={(e) => setMyName(e.target.value)} placeholder="Display name" className="w-44 rounded-lg border border-neutral-200 bg-transparent px-2 py-1 text-xs dark:border-white/15" />
                    <span className="text-[10px] text-neutral-400">Rename, create communities, share location, attach files, delete &amp; invite.</span>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </CardContent>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowCreate(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-neutral-900" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">New community</h3>
              <button type="button" onClick={() => setShowCreate(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={create} className="flex gap-2">
              <input value={newGroup} onChange={(e) => setNewGroup(e.target.value)} placeholder="Community name" autoFocus className="flex-1 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none dark:border-white/10 dark:bg-white/5" />
              <Button type="submit" size="sm"><Plus size={14} className="mr-1" /> Create</Button>
            </form>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-neutral-500"><ShieldCheck size={13} className="text-green-600" /> The creator becomes the admin automatically.</p>
          </div>
        </div>
      )}

      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setInviteOpen(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-neutral-900" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold"><UserPlus size={16} /> Invite members</h3>
              <button type="button" onClick={() => setInviteOpen(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <textarea value={inviteEmails} onChange={(e) => { setInviteEmails(e.target.value); setInviteMsg('') }} placeholder="friend@email.com, coworker@email.com" rows={2} className="mt-3 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm outline-none dark:border-white/10 dark:bg-white/5" />
            <Button type="button" size="sm" className="mt-2 w-full" onClick={invitation}>{inviteMsg ? <><Link2 size={14} className="mr-1" /> Sent</> : <><Send size={14} className="mr-1" /> Send invites</>}</Button>
            {inviteMsg && <p className="mt-2 rounded-lg bg-neutral-100 px-3 py-2 text-xs text-neutral-600 dark:bg-white/5 dark:text-neutral-300">{inviteMsg}</p>}
          </div>
        </div>
      )}
    </Card>
  )
}

/* ================================================================== */
/* Verify Aadhaar                                                      */
/* ================================================================== */
function VerifyPage() {
  const [sim, setSim] = useState(null)
  const [otpStage, setOtpStage] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpDone, setOtpDone] = useState(false)

  const steps = [
    'Go to myAadhaar: https://myaadhaar.uidai.gov.in',
    'Sign in with your Aadhaar + OTP (one-time password sent to your phone).',
    'Click "Download Offline e-KYC".',
    'Choose a 4-digit share code (any 4 digits) and click Get XML.',
    'Download the file — it is named offlineaadhaar.xml.',
    'Upload that XML file on the Verify page. We check the UIDAI digital signature.',
  ]

  const result = sim && (
    <div className={`mt-4 rounded-2xl border p-4 ${sim.ok ? 'border-green-200 bg-green-500/5' : 'border-red-200 bg-red-500/5'}`}>
      <div className="flex items-center gap-2">
        {sim.ok ? <CheckCircle2 size={20} className="text-green-600" /> : <X size={20} className="text-red-500" />}
        <p className="text-sm font-bold">{sim.ok ? 'Signature verification passed' : 'Signature verification failed'}</p>
      </div>
      <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">{sim.msg}</p>
      {sim.ok && sim.traits && (
        <div className="mt-3 grid gap-2 rounded-xl bg-white/70 p-3 text-xs dark:bg-white/5">
          {sim.traits.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <span className="text-neutral-500">{k}</span>
              <span className="font-semibold tabular-nums">{v}</span>
            </div>
          ))}
        </div>
      )}
      {sim.ok && (
        <p className="mt-3 flex items-start gap-2 text-[11px] text-neutral-500">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-green-600" />
          In the live app these attributes unlock via the 4-digit share code you chose when downloading the e-KYC.
        </p>
      )}
    </div>
  )

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white"><BadgeCheck size={18} /></span>
            <div>
              <h3 className="text-base font-bold">Verify Identity (Aadhaar e-KYC)</h3>
              <p className="text-xs text-neutral-500">Upload the official XML — its digital signature is checked every time.</p>
            </div>
          </div>
          <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-neutral-600 dark:text-neutral-300">
            {steps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-green-500/10 px-3 py-2 text-xs font-medium text-green-700 dark:text-green-300">
            <ShieldCheck size={15} className="mt-0.5 shrink-0" />
            If the file is edited/tampered, the UIDAI signature check fails and the document is rejected.
          </p>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card className="shadow-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white"><ShieldCheck size={18} /></span>
              <div>
                <h3 className="text-base font-bold">Try the check (demo)</h3>
                <p className="text-xs text-neutral-500">Simulated files — results behave exactly like the live signature check.</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setSim({ ok: true, msg: 'Signed by UIDAI (Govt of India). The file was not altered.', traits: [['Name', 'Rafiq Ahmed'], ['Aadhaar', 'XXXX XXXX 1234'], ['DoB', '12/08/1978'], ['Gender', 'Male'], ['Address', 'Ward 14, District HQ, State']] })}>
                <CheckCircle2 size={14} className="mr-1" /> Simulate valid XML
              </Button>
              <Button size="sm" variant="outline" onClick={() => setSim({ ok: false, msg: 'Digital signature validation error — this e-KYC file was edited after download. Upload a fresh copy from myAadhaar.' })}>
                <X size={14} className="mr-1" /> Simulate tampered XML
              </Button>
            </div>
            {result}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white"><Sparkles size={18} /></span>
              <div>
                <h3 className="text-base font-bold">Or verify with Aadhaar OTP (demo)</h3>
                <p className="text-xs text-neutral-500">Enter any 6-digit OTP to see the flow.</p>
              </div>
            </div>
            {otpDone && otp.length === 6 ? (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-green-500/10 px-3 py-2 text-sm font-medium text-green-700 dark:text-green-300">
                <CheckCircle2 size={16} /> OTP matched — identity verified for demo citizen.
              </p>
            ) : otpStage ? (
              <form onSubmit={(e) => { e.preventDefault(); if (otp.length === 6) setOtpDone(true) }} className="mt-4 flex items-end gap-2">
                <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-digit OTP" inputMode="numeric" className="flex-1 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm tracking-[0.4em] outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5" />
                <Button type="submit" size="sm">Verify</Button>
              </form>
            ) : (
              <Button type="button" size="sm" className="mt-4" variant="outline" onClick={() => setOtpStage(true)}>Send demo OTP</Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/* ================================================================== */
/* Schemes                                                             */
/* ================================================================== */
function SchemesPage({ goTo }) {
  const [open, setOpen] = useState(null)
  const s = SAMPLE_POLICIES.find((p) => p.title === open)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">Eligibility &amp; how to apply</span>
        <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">Eligible citizens notified on Dashboard</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SAMPLE_POLICIES.map((p) => (
          <Card key={p.title} className="shadow-card">
            <CardContent className="flex h-full flex-col p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">{p.title}</p>
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-neutral-500 dark:bg-white/10">{p.tag}</span>
              </div>
              <p className="mt-1.5 flex-1 text-xs text-neutral-500">{p.desc}</p>
              <Button type="button" variant="outline" size="sm" className="mt-3 w-full" onClick={() => setOpen(p.title)}>Eligibility &amp; steps</Button>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="flex items-start gap-2 rounded-xl bg-neutral-100 px-3 py-2 text-xs text-neutral-600 dark:bg-white/5 dark:text-neutral-300">
        <MapPin size={14} className="mt-0.5 shrink-0" />
        In the live app, scheme cards adapt to your district and tell you if you might be eligible. Scheme details here are sample summaries — always confirm on official portals.
      </p>

      {s && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/40 p-4" onClick={() => setOpen(null)}>
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-neutral-900" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-neutral-500 dark:bg-white/10">{s.tag}</span>
                <h3 className="mt-2 text-lg font-bold">{s.title}</h3>
              </div>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{s.desc}</p>
            <div className="mt-4 space-y-3">
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-white/5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">Eligibility</p>
                <p className="mt-1 text-sm">{s.eligibility}</p>
              </div>
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-white/5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">Steps</p>
                <p className="mt-1 text-sm">{s.steps}</p>
              </div>
            </div>
            <Button type="button" size="sm" className="mt-5 w-full" onClick={() => { setOpen(null); goTo('report') }}>
              <FileText size={14} className="mr-1" /> Report an issue with this scheme
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ================================================================== */
/* Suggestions                                                         */
/* ================================================================== */
function SuggestionsPage() {
  const [items, setItems] = useState(SAMPLE_SUGGESTIONS)
  const [newIdea, setNewIdea] = useState('')
  const [ref, setRef] = useState('')

  const upvote = (title) => {
    setItems((prev) => prev.map((s) => (s.title === title ? { ...s, votes: s.votes + 1 } : s)))
  }

  const submit = (e) => {
    e.preventDefault()
    if (!newIdea.trim()) return
    setItems((prev) => [{ title: newIdea.trim(), votes: 1, status: 'New' }, ...prev])
    setRef('#SUG-' + Math.floor(10000 + Math.random() * 90000))
    setNewIdea('')
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white"><Lightbulb size={18} /></span>
            <div>
              <h3 className="text-base font-bold">Share an idea for Sabka Adhikar</h3>
              <p className="text-xs text-neutral-500">Submitted ideas are publicly visible and voted up by citizens.</p>
            </div>
          </div>
          {ref ? (
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-green-500/10 px-4 py-3">
              <CheckCircle2 size={20} className="shrink-0 text-green-600" />
              <div className="text-sm">
                <p className="font-semibold">Idea submitted</p>
                <p className="text-xs text-neutral-500">Reference ID: <span className="tabular-nums">{ref}</span>. It is now in the list below.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input value={newIdea} onChange={(e) => setNewIdea(e.target.value)} placeholder="e.g. Add rain-gauge readings to Water Supply reports" className="flex-1 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5" />
              <Button type="submit" size="lg" className="shrink-0"><Plus size={15} className="mr-1" /> Submit idea</Button>
            </form>
          )}
        </CardContent>
      </Card>

      <div className="space-y-2">
        {items.map((s) => (
          <div key={s.title} className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 px-4 py-3 dark:border-white/10">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{s.title}</p>
              <p className="text-xs text-neutral-400">👍 {s.votes} votes</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-blue-300">{s.status}</span>
              <Button size="sm" variant="outline" onClick={() => upvote(s.title)}><Plus size={13} className="mr-1" /> Upvote</Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ================================================================== */
/* Achievements (Progress)                                             */
/* ================================================================== */
function ProgressPage({ goTo }) {
  const earned = SAMPLE_ACHIEVEMENTS.filter((a) => a.unlocked).length
  return (
    <div className="space-y-6">
      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white"><Trophy size={18} /></span>
            <div>
              <h3 className="text-base font-bold">Your achievements</h3>
              <p className="text-xs text-neutral-500">{earned} of {SAMPLE_ACHIEVEMENTS.length} unlocked — badges track your civic contribution.</p>
            </div>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600" style={{ width: `${(earned / SAMPLE_ACHIEVEMENTS.length) * 100}%` }} />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SAMPLE_ACHIEVEMENTS.map((a) => (
          <div key={a.title} className={`rounded-xl border p-4 ${a.unlocked ? 'border-green-200 bg-green-500/5' : 'border-neutral-200 opacity-60 dark:border-white/10'}`}>
            <BadgeCheck size={20} className={a.unlocked ? 'text-green-600' : 'text-neutral-300'} />
            <p className="mt-2 text-sm font-semibold">{a.title}</p>
            <p className="text-[11px] text-neutral-500">{a.unlocked ? a.desc : 'Locked'}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button variant="outline" onClick={() => goTo('report')} className="h-auto flex-col items-start gap-1 p-4 text-left">
          <FileText size={18} className="text-blue-600 dark:text-blue-300" />
          <span className="text-sm font-semibold">Earn "Voice of Citizen" hidden badge</span>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">Report 3 problems from the Report page.</span>
        </Button>
        <Button variant="outline" onClick={() => goTo('peer')} className="h-auto flex-col items-start gap-1 p-4 text-left">
          <MessagesSquare size={18} className="text-blue-600 dark:text-blue-300" />
          <span className="text-sm font-semibold">Earn "Community Builder" hidden badge</span>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">Create a community in Peer Connect.</span>
        </Button>
      </div>
    </div>
  )
}

/* ================================================================== */
/* Settings                                                            */
/* ================================================================== */
function SettingsPage() {
  const { lang } = useUi()
  const [theme, setTheme] = useState('light')

  useEffect(() => {
    setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  }, [])

  const toggleTheme = () => {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', next === 'dark')
    try { localStorage.setItem('setu-theme', next) } catch {}
    setTheme(next)
  }

  const setLanguage = (e) => {
    try {
      localStorage.setItem('setu-lang', e.target.value)
      window.location.reload()
    } catch {}
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white"><Settings size={18} /></span>
            <div>
              <h3 className="text-base font-bold">Appearance</h3>
              <p className="text-xs text-neutral-500">Theme applies across the whole demo.</p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-neutral-200 px-4 py-3 dark:border-white/10">
            <span className="text-sm font-medium">{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className={`relative h-6 w-11 rounded-full transition ${theme === 'dark' ? 'bg-neutral-950' : 'bg-neutral-300'}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${theme === 'dark' ? 'left-[1.4rem]' : 'left-0.5'}`} />
            </button>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white"><Sparkles size={18} /></span>
            <div>
              <h3 className="text-base font-bold">Language</h3>
              <p className="text-xs text-neutral-500">Choose your interface language (applies on reload).</p>
            </div>
          </div>
          <select
            value={lang}
            onChange={setLanguage}
            className="mt-4 w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5"
          >
            {[
              ['en', 'English'], ['hi', 'हिन्दी'], ['mr', 'मराठी'], ['bn', 'বাংলা'], ['ta', 'தமிழ்'], ['te', 'తెలుగు'],
              ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം'], ['gu', 'ગુજરાતી'], ['pa', 'ਪੰਜਾਬੀ'], ['or', 'ଓଡ଼ିଆ'], ['ur', 'اردو'],
            ].map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
          <div className="mt-4 rounded-xl bg-neutral-50 p-4 dark:bg-white/5">
            <p className="flex items-center gap-2 text-xs font-semibold"><User size={14} /> Demo citizen account</p>
            <div className="mt-2 space-y-1 text-xs text-neutral-500">
              <p><b>Name</b> — Demo Citizen</p>
              <p><b>Welfare ID</b> — WELF-4821-0375</p>
              <p><b>State</b> — Delhi</p>
            </div>
            <p className="mt-3 text-[11px] text-neutral-400">Everything here is sample data. Sign in is not required anywhere in the demo.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/* ================================================================== */
/* Main demo app shell — the whole site, no login, demo data           */
/* ================================================================== */
export default function DemoView() {
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    const onNav = (e) => {
      const p = String(e.detail?.path || '')
      for (const [prefix, target] of TAB_FROM_PATH) {
        if (p === prefix || p.startsWith(prefix + '/')) {
          setTab(target)
          window.scrollTo({ top: 0, behavior: 'smooth' })
          return
        }
      }
    }
    window.addEventListener('demo:navigate', onNav)
    return () => window.removeEventListener('demo:navigate', onNav)
  }, [])

  const goTo = (t) => {
    setTab(t)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen pb-16">
      <div className="sticky top-0 z-40 border-b border-neutral-200 bg-white/90 backdrop-blur dark:border-white/10 dark:bg-neutral-950/90">
        <div className="mx-auto flex max-w-content items-center gap-3 px-4 py-3 sm:px-6">
          <button type="button" onClick={() => goTo('overview')} className="flex shrink-0 items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
              <Sparkles size={15} />
            </span>
            <span className="hidden text-sm font-bold sm:block">Sabka Adhikar</span>
          </button>
          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">Demo</span>
          <nav className="ml-auto flex gap-1 overflow-x-auto" aria-label="Demo site sections">
            {NAV.map(({ tab: t, label, icon: Icon }) => (
              <button
                key={t}
                type="button"
                onClick={() => goTo(t)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  tab === t
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:hover:bg-white/10 dark:hover:text-neutral-100'
                }`}
              >
                <Icon size={14} />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="px-4 pt-6 sm:px-6">
        <div className="mx-auto max-w-content">
          {tab === 'overview' && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <Hero />
              <WhySetu />
              <SchemeLinks />
              <BentoGrid />
              <PolicyCaseStudies />
              <Oversight />
            </motion.div>
          )}

          {tab !== 'overview' && (
            <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <div className="mb-6 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
                  {(() => { const n = NAV.find((x) => x.tab === tab); const I = n?.icon || House; return <I size={20} /> })()}
                </span>
                <div>
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{NAV.find((x) => x.tab === tab)?.label}</h1>
                  <p className="text-xs text-neutral-500">Demo environment — sample data, no login.</p>
                </div>
              </div>

              {tab === 'dashboard' && <DashboardPage goTo={goTo} />}
              {tab === 'report' && <ReportPage delivered={(cat) => goTo('peer')} />}
              {tab === 'peer' && <PeerPage />}
              {tab === 'verify' && <VerifyPage />}
              {tab === 'schemes' && <SchemesPage goTo={goTo} />}
              {tab === 'suggestions' && <SuggestionsPage />}
              {tab === 'progress' && <ProgressPage goTo={goTo} />}
              {tab === 'settings' && <SettingsPage />}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}