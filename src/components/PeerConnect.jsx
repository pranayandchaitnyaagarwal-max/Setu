'use client'

import { useEffect, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useUi } from '@/lib/ui'
import { motion } from 'framer-motion'
import { Plus, ShieldCheck, Send, Paperclip, Camera, X, FileText, UserPlus, Link2, MapPin, Trash2, LogIn, Bot, Users, ChevronLeft, ChevronRight, CheckCheck, Smile, ArrowDown, Flag } from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import VoiceInput from '@/components/VoiceInput'
import CameraCapture from '@/components/CameraCapture'
import SahayakChat from '@/components/SahayakChat'
import { isPointInIndia, countryCodeFromGeo, NOT_IN_INDIA_MSG } from '@/lib/india'

const REACTION_EMOJIS = ['👍', '❤️', '😄', '😢', '😮', '🎉']

function timeAgo(ts) {
  const t = Number(ts)
  if (!Number.isFinite(t)) return ''
  const s = Math.floor((Date.now() - t) / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return m + 'm ago'
  const h = Math.floor(m / 60)
  if (h < 24) return h + 'h ago'
  return Math.floor(h / 24) + 'd ago'
}

function clockTime(ts) {
  const t = Number(ts)
  if (!Number.isFinite(t)) return ''
  try {
    return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

// Day label for message separators: "Today" / "Yesterday" / a short date.
function dayLabel(ts, u) {
  const t = Number(ts)
  if (!Number.isFinite(t)) return ''
  const now = new Date()
  const d = new Date(t)
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diffDays = Math.round((startOf(now) - startOf(d)) / 86400000)
  if (diffDays === 0) return u('peerToday')
  if (diffDays === 1) return u('peerYesterday')
  try {
    return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' })
  } catch {
    return ''
  }
}

function colorFor(str) {
  let h = 0
  for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) % 360
  return `hsl(${h} 65% 55%)`
}

function isUserId(v) {
  const s = String(v || '')
  return /^mock-user-/.test(s) || /^c[a-z0-9]{20,}$/.test(s)
}

function parseAttachment(raw) {
  if (!raw) return null
  // Large/chunked attachments are stored as a raw data URL (not JSON).
  if (typeof raw === 'string' && /^data:image\//i.test(raw)) {
    return { type: 'image', name: 'Image', data: raw }
  }
  if (typeof raw === 'string' && /^data:[a-z0-9.+-]+\/[a-z0-9.+-]+/i.test(raw)) {
    return { type: 'file', name: 'File', data: raw }
  }
  try {
    const a = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (a && (a.type === 'image' || a.type === 'file')) return a
  } catch { }
  return null
}

function readFile(file) {
  return new Promise((resolve) => {
    const isImage = file.type.startsWith('image/')
    if (!isImage) {
      resolve({ type: 'file', name: file.name, data: '' })
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve({ type: 'image', name: file.name, data: reader.result })
    reader.readAsDataURL(file)
  })
}

const BIGFILE = 2 * 1024 * 1024 // use the chunked upload path above this size

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => {
      const result = String(reader.result || '')
      resolve(result.slice(result.indexOf(',') + 1)) // strip the data URL prefix
    }
    reader.readAsDataURL(blob)
  })
}

// Stream a large file to the server in ~2 MB base64 chunks, then finalise it
// into a staged attachment that the message POST consumes by id.
async function uploadLarge(file) {
  const start = await fetch('/api/upload/start', { method: 'POST' })
  const startData = await start.json().catch(() => null)
  if (!start.ok || !startData?.uploadId) {
    throw new Error(startData?.error || 'Could not start the upload.')
  }
  const uploadId = startData.uploadId
  const step = 2 * 1024 * 1024 // 2 MB binary per chunk
  const total = Math.ceil(file.size / step)
  for (let i = 0; i < total; i++) {
    const slice = file.slice(i * step, Math.min((i + 1) * step, file.size))
    const data = await blobToBase64(slice)
    const res = await fetch('/api/upload/chunk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uploadId, idx: i, data }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => null)
      throw new Error(err?.error || 'Upload failed.')
    }
  }
  const fin = await fetch('/api/upload/finish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uploadId, mime: file.type || 'image/jpeg', name: file.name }),
  })
  const finData = await fin.json().catch(() => null)
  if (!fin.ok || !finData?.attachmentId) {
    throw new Error(finData?.error || 'Could not finalise the upload.')
  }
  return finData.attachmentId
}

export default function PeerConnect({ userName, userId }) {
  const SAHAYAK_KEY = '__sahayak__'
  const { u, speechLang } = useUi()
  const { data: session, status: sessionStatus } = useSession()
  const sessionUser = session?.user
  const signedIn = sessionStatus === 'authenticated'
  const effectiveUserId = userId || sessionUser?.id || null
  const [groups, setGroups] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [admins, setAdmins] = useState([])
  const [groupId, setGroupId] = useState(null)
  const [draft, setDraft] = useState('')
  const [name, setName] = useState(userName || '')
  // myName must be declared before `isAdmin`/`isOwnMessage` below read it
  // during render (a late declaration here is a temporal dead zone bug that
  // crashes the whole chat for signed-in users).
  const myName = signedIn ? (name || sessionUser?.name || 'Anonymous') : 'Anonymous'
  const [newGroup, setNewGroup] = useState('')
  const [creating, setCreating] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [sending, setSending] = useState(false)
  const [pendingAttach, setPendingAttach] = useState(null)
  const [attachUploading, setAttachUploading] = useState(false)
  const [showCamera, setShowCamera] = useState(false)
  const [recommended, setRecommended] = useState([])
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmails, setInviteEmails] = useState('')
  const [inviteSending, setInviteSending] = useState(false)
  const [inviteMsg, setInviteMsg] = useState('')
  const [postError, setPostError] = useState('')
  const [locatingChat, setLocatingChat] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const [nameSaving, setNameSaving] = useState(false)
  const [nameSaved, setNameSaved] = useState(false)
  const [presence, setPresence] = useState([])
  const [lightbox, setLightbox] = useState(null)
  const [atBottom, setAtBottom] = useState(true)
  const [reactFor, setReactFor] = useState(null)
  // Mobile: only one pane is visible at a time, like a native chat app. The
  // list screen shows communities/Sahayak; tapping one opens the full-screen
  // chat with a back button. On desktop both panes are always visible.
  const [listOpen, setListOpen] = useState(true)
  const scrollRef = useRef(null)
  const fileRef = useRef(null)
  const loadSeq = useRef(0)
  const typingTimer = useRef(null)

  const shareLocation = () => {
    if (!navigator.geolocation || !selected) return
    setLocatingChat(true)
    setPostError('')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        let data = null
        try {
          const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`)
          data = await res.json()
        } catch {
          data = null
        }
        // Authoritative India check (geocoder country), bounding box as fallback.
        const code = countryCodeFromGeo(data)
        const inIndia = code === 'IN' || (!code && isPointInIndia(latitude, longitude))
        if (!inIndia) {
          setPostError(NOT_IN_INDIA_MSG)
          setLocatingChat(false)
          return
        }
        const loc = data?.city || data?.locality || data?.principalSubdivision || 'India'
        const district = data?.localityInfo?.administrative?.filter((a) => a.adminLevel === 4)?.map((a) => a.name)?.join(', ') || ''
        const state = data?.principalSubdivision || ''
        // Users asked for the exact location, so the full address plus the raw
        // coordinates and a map link are shared so the authorities can pinpoint.
        const area = `${loc}${district && district !== loc ? `, ${district}` : ''}${state && state !== loc ? `, ${state}` : ''}`
        const lat = Number(latitude).toFixed(6)
        const lng = Number(longitude).toFixed(6)
        const full = `📍 ${area}\nExact location: ${lat}, ${lng}\nMap: https://www.google.com/maps?q=${lat},${lng}`
        try {
          await fetch('/api/community', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category: selected, name: myName, message: full }),
          })
        } catch {
          await fetch('/api/community', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category: selected, name: myName, message: `📍 ${area}\nExact location: ${lat}, ${lng}\nMap: https://www.google.com/maps?q=${lat},${lng}` }),
          })
        }
        await loadMessages(selected)
        setLocatingChat(false)
      },
      () => setLocatingChat(false)
    )
  }

  const saveName = async () => {
    const clean = name.trim()
    if (!clean || clean === 'Anonymous' || nameSaving) return
    setNameSaving(true)
    try {
      const res = await fetch('/api/community/name', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: clean }),
      })
      const data = await res.json()
      if (res.ok && data?.name) setName(data.name)
      else if (data?.error) setPostError(data.error)
    } catch { }
    setNameSaving(false)
    setNameSaved(true)
    setTimeout(() => setNameSaved(false), 2500)
  }

  const deleteMsg = async (id, mode) => {
    if (mode === 'everyone' && !confirm('Delete this message for everyone? This cannot be undone.')) return
    if (mode === 'me' && !confirm('Delete this message for you only?')) return
    // Optimistic removal so the message disappears instantly (no refresh). The
    // reload below keeps the list in sync if the server call fails.
    setMessages((prev) => prev.filter((m) => m.id !== id))
    try {
      const res = await fetch('/api/community', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, mode }),
        cache: 'no-store',
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        alert(data?.error || 'Could not delete the message.')
      }
      await loadMessages(selected)
    } catch { }
  }

  const reportMsg = async (m) => {
    const answer = prompt(
      'Report this message for moderators. Type one of: spam, abusive, inappropriate (sexual/profanity), dangerous, other.'
    )
    if (!answer) return
    const clean = answer.trim().toLowerCase()
    const reason = ['spam', 'abusive', 'inappropriate', 'dangerous', 'other'].includes(clean) ? clean : 'other'
    try {
      const res = await fetch('/api/community/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId: m.userId || m.name || '', messageId: m.id, reason }),
        cache: 'no-store',
      })
      const data = await res.json().catch(() => null)
      if (res.ok) {
        alert('Thank you. This report has been passed to the moderators.')
      } else {
        alert(data?.error || 'Could not submit the report. Please sign in and try again.')
      }
    } catch { }
  }

  const isIdBased = admins.some(isUserId)
  const isAdmin = signedIn && selected && selected !== SAHAYAK_KEY && (
    (effectiveUserId && admins.includes(effectiveUserId)) ||
    (!isIdBased && myName && admins.includes(myName))
  )
  const isOwnMessage = (m) =>
    signedIn && ((m.userId && effectiveUserId && m.userId === effectiveUserId) || (m.name && m.name === myName))

  const selectedGroup = groups.find((g) => g.key === selected)
  const memberCount = selectedGroup?.memberCount || selectedGroup?.members?.length || 0

  const onlinePeers = presence.filter((p) => p.isOnline && (p.userId ? p.userId !== effectiveUserId : p.name !== myName))
  const typingPeers = onlinePeers.filter((p) => p.typing)

  // Map user ids to display names from the loaded messages so the group-info
  // sheet can show admins by name instead of opaque ids.
  const idToName = {}
  for (const m of messages) {
    if (m.userId && m.name && !idToName[m.userId]) idToName[m.userId] = m.name
  }
  const adminNames = (admins || []).map((a) => {
    if (isUserId(a)) return idToName[a] || a.slice(0, 8)
    return a
  })

  const promote = async (m) => {
    const targetName = m?.name || ''
    if (!targetName || !confirm(`Make ${targetName} an admin of this group?`)) return
    try {
      const res = await fetch('/api/community', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: selected, name: targetName, targetId: m.userId || '', currentUser: myName }),
      })
      const data = await res.json()
      if (data.admins) setAdmins(data.admins)
      else if (data.error) alert(data.error)
    } catch { }
  }

  const inviteLink = `${typeof window !== 'undefined' ? window.location.origin : ''}/communities?group=${selected || ''}`

  const sendInvites = async () => {
    const emails = inviteEmails.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean)
    if (!emails.length) {
      setInviteMsg('Enter at least one email address.')
      return
    }
    setInviteSending(true)
    setInviteMsg('')
    try {
      const res = await fetch('/api/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emails,
          groupName: selectedGroup?.name || 'Sabka Adhikar community',
          inviteLink,
          inviter: myName,
        }),
      })
      const data = await res.json()
      if (data.needsConfig) {
        setInviteMsg('Email sending is not configured on this deployment — here is your invite link to share:')
        navigator.clipboard?.writeText(inviteLink)
        return
      }
      if (data.ok) {
        const done = (data.results || []).filter((r) => r.ok).length
        setInviteMsg(`Invitations sent to ${done} of ${emails.length} recipient(s).`)
      } else {
        setInviteMsg(data.error || 'Could not send the invitations.')
      }
    } catch { setInviteMsg('Could not send the invitations.') }
    setInviteSending(false)
  }

  const loadGroups = async () => {
    try {
      const res = await fetch('/api/community/groups')
      const data = await res.json()
      const list = data.groups || []
      setGroups(list)
      setRecommended(data.recommended || [])
      const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
      const initialGroup = params.get('group')
      if (initialGroup && list.some((g) => g.key === initialGroup)) {
        setSelected(initialGroup)
      } else {
        setSelected((prev) => prev || list[0]?.key || null)
      }
    } catch { }
  }

  const loadMessages = async (cat) => {
    if (!cat || cat === SAHAYAK_KEY) return
    const seq = ++loadSeq.current
    try {
      const res = await fetch('/api/community?category=' + encodeURIComponent(cat), { cache: 'no-store' })
      const data = await res.json()
      if (seq !== loadSeq.current) return
      setMessages((data.messages || []).filter((m) => m && typeof m === 'object'))
      setAdmins((data.admins || []).filter((a) => typeof a === 'string'))
      setGroupId(data.createdById || null)
      setPresence(data.presence || [])
    } catch { }
  }

  useEffect(() => { loadGroups() }, [])
  // Load the server-stored chat display name so attribution is always the
  // canonical name (client edits can not rename others).
  useEffect(() => {
    if (!signedIn) return
    let active = true
    fetch('/api/community/name')
      .then((r) => r.json())
      .then((d) => { if (active && d?.name) setName(d.name) })
      .catch(() => {})
    return () => { active = false }
  }, [signedIn])
  useEffect(() => {
    if (!selected || selected === SAHAYAK_KEY) return
    loadMessages(selected)
  }, [selected])
  useEffect(() => {
    if (!selected || selected === SAHAYAK_KEY) return
    const id = setInterval(() => loadMessages(selected), 8000)
    return () => clearInterval(id)
  }, [selected])
  useEffect(() => {
    if (scrollRef.current && atBottom) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, atBottom])

  const onScroll = () => {
    if (!scrollRef.current) return
    const el = scrollRef.current
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 60
    if (near && !atBottom) setAtBottom(true)
    else if (!near && atBottom) setAtBottom(false)
  }

  const jumpToBottom = () => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }

  // Live typing indicator: broadcast while the draft is non-empty (throttled),
  // clear it as soon as the message is sent or the draft is emptied.
  const lastTypingSent = useRef(0)
  const sendTyping = (typing) => {
    if (!signedIn || !selected || selected === SAHAYAK_KEY) return
    const now = Date.now()
    if (typing && now - lastTypingSent.current < 2500) return
    lastTypingSent.current = now
    fetch('/api/community/typing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: selected, typing }),
    }).catch(() => {})
  }

  useEffect(() => {
    if (!signedIn || !selected || selected === SAHAYAK_KEY) return
    if (draft.trim()) {
      if (!typingTimer.current) typingTimer.current = setInterval(() => sendTyping(true), 3000)
      sendTyping(true)
    } else {
      if (typingTimer.current) { clearInterval(typingTimer.current); typingTimer.current = null }
      sendTyping(false)
    }
  }, [draft, selected, signedIn])
  useEffect(() => {
    return () => { if (typingTimer.current) { clearInterval(typingTimer.current); typingTimer.current = null } }
  }, [])

  useEffect(() => {
    if (selected !== SAHAYAK_KEY) setReactFor(null)
  }, [selected])

  const toggleReaction = async (m, emoji) => {
    if (!signedIn) {
      alert('Please sign in to react to messages.')
      return
    }
    try {
      const res = await fetch('/api/community/reaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: selected, id: m.id, emoji }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) alert(data?.error || 'Could not update the reaction.')
      setReactFor(null)
      await loadMessages(selected)
    } catch { }
  }

  const createGroup = async (e) => {
    e.preventDefault()
    if (!newGroup.trim()) return
    setCreating(true)
    try {
      const res = await fetch('/api/community/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newGroup, createdBy: myName }),
      })
      const data = await res.json()
      if (data.group) {
        setNewGroup('')
        setShowCreate(false)
        await loadGroups()
        setSelected(data.group.key)
      } else if (data.error) {
        alert(data.error)
      }
    } catch { }
    setCreating(false)
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 1073741824) {
      alert('File is too large (max 1 GB).')
      return
    }
    // Small images keep the classic inline data-URL path (one request). Larger
    // files stream to the server in chunks so they are not blocked by request
    // body limits — the staged result is posted by id.
    if (file.size <= BIGFILE) {
      const parsed = await readFile(file)
      setPendingAttach(parsed)
    } else {
      setAttachUploading(true)
      setPostError('')
      try {
        const attachmentId = await uploadLarge(file)
        setPendingAttach({ type: 'staged', name: file.name, attachmentId })
      } catch (err) {
        setPostError(err?.message || 'Could not upload that file.')
      } finally {
        setAttachUploading(false)
      }
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const onCameraCapture = (dataUrl) => {
    setPendingAttach({ type: 'image', name: `photo-${Date.now()}.jpg`, data: dataUrl })
    setShowCamera(false)
  }

  const send = async (e) => {
    e.preventDefault()
    if (!draft.trim() && !pendingAttach) return
    if (!selected) return
    if (attachUploading) return
    setPostError('')
    setSending(true)
    try {
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selected,
          name: myName,
          message: draft,
          attachment: pendingAttach && pendingAttach.type !== 'staged' ? JSON.stringify(pendingAttach) : null,
          attachmentId: pendingAttach?.type === 'staged' ? pendingAttach.attachmentId : null,
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setPostError(data?.error || 'Your message could not be posted. Please keep it respectful.')
        setSending(false)
        return
      }
      setDraft('')
      setPendingAttach(null)
      await loadMessages(selected)
    } catch { }
    setSending(false)
  }

  const inSahayak = selected === SAHAYAK_KEY

  return (
    <Card className="overflow-hidden border-neutral-100 shadow-card dark:border-white/10">
      <CardContent className="p-0">
        <div className="flex h-[min(40rem,calc(100svh-13rem))] min-h-[22rem] flex-col lg:h-[40rem] lg:flex-row">
          {/* Communities rail */}
          <aside className={`${listOpen ? 'flex' : 'hidden'} w-full flex-1 shrink-0 flex-col border-b border-neutral-200 bg-neutral-50 dark:border-white/10 dark:bg-neutral-900/50 lg:flex lg:w-64 lg:flex-none lg:border-b-0 lg:border-r`}>
            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-white/10">
              <span className="text-sm font-semibold">{u('peerCommunities')}</span>
              {signedIn && (
                <button
                  type="button"
                  onClick={() => setShowCreate(true)}
                  title={u('peerNewCommunity')}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-500 transition hover:bg-white dark:border-white/15 dark:text-neutral-300 dark:hover:bg-white/10"
                >
                  <Plus size={16} />
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto px-2 py-3">
              <div className="mb-2 space-y-1">
                <button
                  type="button"
                  onClick={() => { setSelected(SAHAYAK_KEY); setListOpen(false) }}
                  className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition ${
                    selected === SAHAYAK_KEY
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      : 'text-neutral-700 hover:bg-white dark:text-neutral-300 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs">
                    <Bot size={15} />
                  </span>
                  <span className="flex-1 truncate">
                    {u('peerSahayak')}
                  </span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${selected === SAHAYAK_KEY ? 'bg-white/20 text-white' : 'bg-blue-500/15 text-blue-600 dark:text-blue-300'}`}>
                    AI
                  </span>
                </button>
              </div>
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                {u('peerYourCommunities')}
              </p>
              <div className="space-y-1">
                {groups.length === 0 && (
                  <p className="px-2 py-2 text-xs text-neutral-400">{u('peerNoCommunities')}</p>
                )}
                {groups.map((g) => {
                  const active = selected === g.key
                  const members = g.members || []
                  const isMine =
                    (g.createdById && effectiveUserId && g.createdById === effectiveUserId) ||
                    (!g.createdById && (members.includes(myName) || g.createdBy === myName))
                  return (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => { setSelected(g.key); setListOpen(false) }}
                      className={`flex w-full items-center gap-2 rounded-xl px-2 py-2.5 text-left text-sm transition active:scale-[0.98] ${
                        active
                          ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                          : 'text-neutral-700 hover:bg-white dark:text-neutral-300 dark:hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                        style={{ backgroundColor: colorFor(g.name) }}
                      >
                        {String(g.name || '?').charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{g.name}</span>
                        <span className={`block text-[11px] ${active ? 'text-white/60 dark:text-neutral-400' : 'text-neutral-400'}`}>
                          {g.online > 0 ? (
                            <>
                              <span className="mr-1 inline-flex h-1.5 w-1.5 rounded-full bg-green-500 align-middle" aria-hidden="true" />
                              {u('peerOnline').replace('{n}', String(g.online))}
                            </>
                          ) : (
                            u('peerMembers').replace('{n}', String(g.memberCount || g.members?.length || 0))
                          )}
                        </span>
                      </span>
                      <ChevronRight size={15} className="shrink-0 text-neutral-300 dark:text-neutral-600" aria-hidden="true" />
                      {isMine && (
                        <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">
                          A
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

            </div>
            {!signedIn && (
              <div className="border-t border-neutral-200 p-3 dark:border-white/10 lg:hidden">
                <Link
                  href="/login?callbackUrl=/communities"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-neutral-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                >
                  <LogIn size={15} /> Sign in to join
                </Link>
              </div>
            )}
          </aside>

          {/* Chat area */}
          <section className={`${listOpen ? 'hidden' : 'flex'} min-w-0 flex-1 flex-col lg:flex`}>
            <header className="flex items-center justify-between gap-2 border-b border-neutral-200 px-2 py-2 dark:border-white/10 sm:px-4">
              {!inSahayak && !listOpen && (
                <button
                  type="button"
                  onClick={() => setListOpen(true)}
                  aria-label={u('peerBack')}
                  title={u('peerBack')}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/10 lg:hidden"
                >
                  <ChevronLeft size={20} />
                </button>
              )}
              <button
                type="button"
                onClick={() => !inSahayak && setInfoOpen(true)}
                className={`flex min-w-0 flex-1 items-center gap-2 text-left ${inSahayak ? 'cursor-default' : 'transition hover:opacity-80'}`}
              >
                {inSahayak ? (
                  <>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                      <Bot size={18} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{u('peerSahayak')}</span>
                      <span className="block text-[11px] text-neutral-400">AI · 22 {u('peerLanguages').toLowerCase()}</span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: colorFor(selectedGroup?.name || '?') }}>
                      {String(selectedGroup?.name || '?').charAt(0).toUpperCase()}
                      {onlinePeers.length > 0 && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-green-500 dark:border-white/95" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0 overflow-hidden">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold">{selectedGroup?.name || '—'}</span>
                        {groupId && effectiveUserId && groupId === effectiveUserId && (
                          <span className="shrink-0 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">
                            {u('peerRoleAdmin')}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-neutral-400">
                        <Users size={11} className="shrink-0" aria-hidden="true" />
                        <span>{u('peerMembers').replace('{n}', String(memberCount))}</span>
                        <span>·</span>
                        <span>{u('peerMsgCount').replace('{n}', String(messages.length))}</span>
                        {onlinePeers.length > 0 && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400">
                              <span className="h-1.5 w-1.5 rounded-full bg-green-500" aria-hidden="true" />
                              {u('peerOnline').replace('{n}', String(onlinePeers.length))}
                            </span>
                          </>
                        )}
                      </span>
                    </span>
                    <ChevronRight size={15} className="shrink-0 text-neutral-300 dark:text-neutral-600" aria-hidden="true" />
                  </>
                )}
              </button>
              {!inSahayak && (
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-300 dark:hover:bg-white/10 sm:px-3"
                >
                  <UserPlus size={14} aria-hidden="true" /> <span className="hidden sm:inline">{u('peerInvite')}</span>
                </button>
              )}
            </header>

            {inSahayak ? (
              <div className="flex-1 min-h-0">
                <SahayakChat />
              </div>
            ) : (
              <>
              <div className="relative min-h-0 flex-1">
                <div ref={scrollRef} onScroll={onScroll} className="h-full overflow-y-auto overscroll-contain bg-neutral-100 px-2.5 py-3 dark:bg-neutral-900/60 sm:px-3 sm:py-4">
                  {messages.length === 0 && (
                    <p className="pt-10 text-center text-sm text-neutral-400">{u('peerEmpty')}</p>
                  )}
                  {messages.map((m, i) => {
                    const att = parseAttachment(m.attachment)
                    const own = isOwnMessage(m)
                    const isCreatorOf = Boolean(m.userId && groupId && m.userId === groupId)
                    const isMsgAdmin = (m.userId && admins.includes(m.userId)) || (!m.userId && admins.includes(m.name))
                    const reactions = m.reactions || {}
                    const reactionEntries = Object.entries(reactions)
                    const dayLabelNow = dayLabel(m.at, u)
                    const dayLabelPrev = i > 0 ? dayLabel(messages[i - 1]?.at, u) : null
                    const showDay = dayLabelNow && dayLabelNow !== dayLabelPrev
                    return (
                      <div key={m.id}>
                        {showDay && (
                          <div className="my-4 flex items-center gap-3">
                            <span className="h-px flex-1 bg-neutral-200 dark:bg-white/10" />
                            <span className="rounded-full bg-neutral-200/70 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:bg-white/10 dark:text-neutral-300">
                              {dayLabelNow}
                            </span>
                            <span className="h-px flex-1 bg-neutral-200 dark:bg-white/10" />
                          </div>
                        )}
                        {own ? (
                          <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            className="mb-2 flex justify-end"
                          >
                            <div className="max-w-[78%]">
                              <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-blue-600 to-indigo-600 px-3 py-2 shadow-sm">
                                {m.message && (
                                  <p className="whitespace-pre-wrap break-words text-sm text-white">
                                    {m.message}
                                  </p>
                                )}
                                {att?.type === 'image' && att.data && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={att.data}
                                    alt={att.name}
                                    onClick={() => setLightbox(att.data)}
                                    className="mt-2 max-h-64 cursor-zoom-in rounded-xl"
                                  />
                                )}
                                {att?.type === 'file' && (
                                  <a
                                    href={att.data || '#'}
                                    download={att.data ? att.name : undefined}
                                    className="mt-2 inline-flex items-center gap-2 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white"
                                  >
                                    <FileText size={14} /> {att.name}
                                  </a>
                                )}
                              </div>
                              <div className="mt-0.5 flex items-center justify-end gap-1.5 px-1">
                                <span className="text-[10px] text-neutral-400">{clockTime(m.at)}</span>
                                <CheckCheck size={12} className="shrink-0 text-sky-500" aria-label="Delivered" aria-hidden="true" />
                              </div>
                              {signedIn && (
                                <div className="mt-0.5 flex justify-end gap-1 px-1">
                                  {reactionEntries.map(([emoji, r]) => (
                                    <button
                                      key={emoji}
                                      type="button"
                                      onClick={() => toggleReaction(m, emoji)}
                                      title={r.mine ? 'Remove your reaction' : 'React'}
                                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ${
                                        r.mine
                                          ? 'border-blue-400 bg-blue-50 text-blue-700 dark:border-white/20 dark:bg-white/10 dark:text-blue-200'
                                          : 'border-neutral-200 bg-white text-neutral-500 hover:bg-neutral-50 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-300'
                                      }`}
                                    >
                                      <span>{emoji}</span>
                                      <span className="text-[10px] font-semibold">{r.count}</span>
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() => setReactFor(reactFor === m.id ? null : m.id)}
                                    className="inline-flex items-center justify-center rounded-full border border-neutral-200 bg-white px-1.5 text-neutral-500 transition hover:bg-neutral-50 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-300"
                                    aria-label="Add a reaction"
                                  >
                                    <Smile size={12} />
                                  </button>
                                </div>
                              )}
                              {reactFor === m.id && (
                                <div className="mt-1 flex justify-end">
                                  <div className="inline-flex items-center gap-0.5 rounded-full border border-neutral-200 bg-white px-1.5 py-1 shadow-sm dark:border-white/10 dark:bg-neutral-800">
                                    {REACTION_EMOJIS.map((e) => (
                                      <button
                                        key={e}
                                        type="button"
                                        onClick={() => toggleReaction(m, e)}
                                        className="rounded-full px-1 text-base transition hover:bg-neutral-100 dark:hover:bg-white/10"
                                      >
                                        {e}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {signedIn && (
                                <div className="mt-0.5 flex items-center justify-end gap-2 px-1">
                                  <button
                                    type="button"
                                    onClick={() => deleteMsg(m.id, 'me')}
                                    className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-red-500 dark:text-neutral-500"
                                    title="Delete this message for you only"
                                  >
                                    <Trash2 size={11} /> {u('peerDeleteMe')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteMsg(m.id, 'everyone')}
                                    className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-red-500 dark:text-neutral-500"
                                    title="Delete this message for everyone in this group"
                                  >
                                    <Trash2 size={11} /> {u('peerDeleteAll')}
                                  </button>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            className="mb-2 flex gap-2"
                          >
                            <span
                              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full p-1 text-xs font-bold text-white"
                              style={{ background: `radial-gradient(circle at 30% 30%, ${colorFor(m.name)}cc, ${colorFor(m.name)} 60%)` }}
                            >
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/10">
                                {String(m.name || '?').charAt(0).toUpperCase()}
                              </span>
                            </span>
                            <div className="max-w-[78%]">
                              <div className="mb-0.5 flex items-baseline gap-1.5 pl-1">
                                <span className="text-xs font-semibold" style={{ color: colorFor(m.name) }}>{m.name}</span>
                                {(isCreatorOf || isMsgAdmin) && (
                                  <span className="flex items-center gap-1">
                                    <ShieldCheck size={11} className="text-amber-500" aria-hidden="true" />
                                    <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">
                                      {u(isCreatorOf ? 'peerRoleCreator' : 'peerRoleAdmin')}
                                    </span>
                                  </span>
                                )}
                                <span className="text-[10px] uppercase tracking-wide text-neutral-400">{timeAgo(m.at)}</span>
                              </div>
                              <div className="rounded-2xl rounded-tl-sm border border-neutral-200 bg-white px-3 py-2 shadow-sm dark:border-white/10 dark:bg-neutral-800">
                                {m.message && (
                                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-neutral-700 dark:text-neutral-200">
                                    {m.message}
                                  </p>
                                )}
                                {att?.type === 'image' && att.data && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={att.data}
                                    alt={att.name}
                                    onClick={() => setLightbox(att.data)}
                                    className="mt-2 max-h-64 cursor-zoom-in rounded-xl"
                                  />
                                )}
                                {att?.type === 'file' && (
                                  <a
                                    href={att.data || '#'}
                                    download={att.data ? att.name : undefined}
                                    className="mt-2 inline-flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:bg-white/10 dark:text-neutral-200"
                                  >
                                    <FileText size={14} /> {att.name}
                                  </a>
                                )}
                              </div>
                              {signedIn && (reactionEntries.length > 0 || true) && (
                                <div className="mt-1 flex flex-wrap items-center gap-1 pl-1">
                                  {reactionEntries.length > 0 && reactionEntries.map(([emoji, r]) => (
                                    <button
                                      key={emoji}
                                      type="button"
                                      onClick={() => toggleReaction(m, emoji)}
                                      title={r.mine ? 'Remove your reaction' : 'React'}
                                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ${
                                        r.mine
                                          ? 'border-blue-400 bg-blue-50 text-blue-700 dark:border-white/20 dark:bg-white/10 dark:text-blue-200'
                                          : 'border-neutral-200 bg-white text-neutral-500 hover:bg-neutral-50 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-300'
                                      }`}
                                    >
                                      <span>{emoji}</span>
                                      <span className="text-[10px] font-semibold">{r.count}</span>
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() => setReactFor(reactFor === m.id ? null : m.id)}
                                    className="inline-flex items-center justify-center rounded-full border border-neutral-200 bg-white px-1.5 text-neutral-500 transition hover:bg-neutral-50 dark:border-white/10 dark:bg-neutral-800 dark:text-neutral-300"
                                    aria-label="Add a reaction"
                                  >
                                    <Smile size={12} />
                                  </button>
                                </div>
                              )}
                              {reactFor === m.id && (
                                <div className="relative mt-1 pl-1">
                                  <div className="inline-flex items-center gap-0.5 rounded-full border border-neutral-200 bg-white px-1.5 py-1 shadow-sm dark:border-white/10 dark:bg-neutral-800">
                                    {REACTION_EMOJIS.map((e) => (
                                      <button
                                        key={e}
                                        type="button"
                                        onClick={() => toggleReaction(m, e)}
                                        className="rounded-full px-1 text-base transition hover:bg-neutral-100 dark:hover:bg-white/10"
                                      >
                                        {e}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {signedIn && (
                                <div className="mt-0.5 flex items-center gap-1 pl-1">
                                  <button
                                    type="button"
                                    onClick={() => reportMsg(m)}
                                    className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-amber-600 dark:text-neutral-500"
                                    title="Report this message to moderators"
                                  >
                                    <Flag size={11} /> {u('peerReport')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteMsg(m.id, 'me')}
                                    className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-red-500 dark:text-neutral-500"
                                    title="Hide this message for you only"
                                  >
                                    <Trash2 size={11} /> {u('peerDeleteMe')}
                                  </button>
                                  {isAdmin && (m.userId ? m.userId !== effectiveUserId : true) && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => deleteMsg(m.id, 'everyone')}
                                        className="ml-1 inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-red-500 dark:text-neutral-500"
                                        title="Admin: delete this message for everyone"
                                      >
                                        <Trash2 size={11} /> {u('peerDeleteAll')}
                                      </button>
                                      {!isMsgAdmin && (
                                        <button
                                        type="button"
                                        onClick={() => promote(m)}
                                        className="ml-1 inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-amber-600 dark:text-neutral-500"
                                        title="Make this user an admin"
                                      >
                                        <ShieldCheck size={11} /> {u('peerPromote')}
                                        </button>
                                      )}
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {typingPeers.length > 0 && (
                  <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center gap-2 rounded-xl bg-white/90 px-3 py-1.5 text-[11px] text-neutral-500 shadow-sm dark:bg-neutral-800/90 dark:text-neutral-300">
                    <span className="flex items-center gap-0.5">
                      <span className="h-1 w-1 animate-bounce rounded-full bg-neutral-400 [animation-delay:-0.3s]" />
                      <span className="h-1 w-1 animate-bounce rounded-full bg-neutral-400 [animation-delay:-0.15s]" />
                      <span className="h-1 w-1 animate-bounce rounded-full bg-neutral-400" />
                    </span>
                    {typingPeers.length === 1
                      ? u('peerTyping').replace('{name}', typingPeers[0].name)
                      : u('peerTypingN').replace('{n}', String(typingPeers.length))}
                  </div>
                )}

                {!atBottom && (
                  <button
                    type="button"
                    onClick={jumpToBottom}
                    aria-label="Jump to latest"
                    className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-neutral-950 text-white shadow-lg transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                  >
                    <ArrowDown size={16} />
                  </button>
                )}
              </div>

              {/* Composer */}
              <div className="border-t border-neutral-200 p-2.5 dark:border-white/10 sm:p-3">
                {postError && (
                  <p className="mb-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">{postError}</p>
                )}
                {!signedIn ? (
                  <div className="flex flex-col items-center gap-2 py-2 text-center">
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">
                      Sign in to post messages, share your location and moderate this community.
                    </p>
                    <Link
                      href="/login?callbackUrl=/communities"
                      className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2 text-sm font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                    >
                      <LogIn size={15} /> Sign in to join
                    </Link>
                  </div>
                ) : (
                  <>
                    {pendingAttach && (
                      <div className="mb-2 flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-2 text-xs dark:bg-white/10">
                        <Paperclip size={14} className="text-neutral-500" />
                        <span className="flex-1 truncate">{pendingAttach.name}</span>
                        {attachUploading && <span className="text-[10px] text-blue-600 dark:text-blue-300">Uploading…</span>}
                        {!attachUploading && (
                          <button type="button" onClick={() => setPendingAttach(null)} aria-label="Remove attachment">
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    )}
                    <div className="flex items-end gap-1 rounded-3xl border border-neutral-200 bg-neutral-50 px-2 pb-[calc(0.375rem+env(safe-area-inset-bottom))] pt-1.5 dark:border-white/15 dark:bg-white/5 min-[420px]:gap-1.5">
                      <label
                        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/10 min-[420px]:h-10 min-[420px]:w-10"
                        title={u('peerAttach')}
                      >
                        <Paperclip size={17} />
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} disabled={attachUploading} />
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowCamera(true)}
                        disabled={attachUploading}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-white/10 min-[420px]:h-10 min-[420px]:w-10"
                        title="Take photo"
                        aria-label="Take photo with camera"
                      >
                        <Camera size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={shareLocation}
                        disabled={locatingChat}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-white/10 min-[420px]:h-10 min-[420px]:w-10"
                        title="Share your location"
                      >
                        <MapPin size={17} />
                      </button>
                      <div className="relative min-w-0 flex-1">
                        <Input
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e) } }}
                          placeholder={u('peerPlaceholder')}
                          className="h-9 border-0 bg-transparent px-2 pr-10 min-[420px]:h-10 focus-visible:ring-0"
                        />
                        <div className="absolute right-1 top-1/2 -translate-y-1/2">
                          <VoiceInput speechLang={speechLang} onResult={(txt) => setDraft((prev) => (prev ? prev + ' ' + txt : txt))} />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={send}
                        disabled={sending || attachUploading || (!draft.trim() && !pendingAttach)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-white transition hover:bg-neutral-700 disabled:opacity-40 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 min-[420px]:h-10 min-[420px]:w-10"
                        title={u('peerSend')}
                      >
                        <Send size={16} />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex w-full items-center gap-2 sm:w-auto">
                        <input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          onBlur={saveName}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveName() } }}
                          placeholder={u('peerName')}
                          className="w-full rounded-lg border border-neutral-200 bg-transparent px-2 py-1 text-xs dark:border-white/15 sm:w-44"
                        />
                        {nameSaved && <span className="shrink-0 text-[10px] text-green-600 dark:text-green-400">Saved</span>}
                      </div>
                      <span className="hidden text-[10px] text-neutral-400 sm:block">{u('peerNameHint')}</span>
                    </div>
                  </>
                )}
              </div>
              </>
            )}
          </section>
        </div>
      </CardContent>

      {/* Photo lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4" onClick={() => setLightbox(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="Enlarged photo" className="max-h-full max-w-full rounded-xl object-contain" />
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Close photo"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Group info sheet */}
      {infoOpen && selectedGroup && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setInfoOpen(false)}>
          <div
            className="w-full max-w-md rounded-t-2xl border border-neutral-200 bg-white p-5 shadow-2xl sm:rounded-2xl dark:border-white/10 dark:bg-neutral-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{u('peerGroupInfo')}</h3>
              <button type="button" onClick={() => setInfoOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-neutral-50 p-3 dark:bg-white/5">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                style={{ backgroundColor: colorFor(selectedGroup.name) }}
              >
                {String(selectedGroup.name || '?').charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{selectedGroup.name}</p>
                <p className="text-xs text-neutral-400">{u('peerMembers').replace('{n}', String(memberCount))}</p>
              </div>
            </div>
            {adminNames.length > 0 && (
              <>
                <p className="mb-1 mt-4 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
                  {u('peerAdmins')}
                </p>
                <ul className="space-y-1">
                  {adminNames.map((a, i) => {
                    const adminId = (admins || [])[i]
                    const isCreatorEntry = Boolean(groupId && adminId && adminId === groupId)
                    return (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <ShieldCheck size={14} className="shrink-0 text-amber-500" aria-hidden="true" />
                        <span className="truncate">{a}</span>
                        {isCreatorEntry && (
                          <span className="shrink-0 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">
                            {u('peerRoleCreator')}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
            <div className="mt-4 flex gap-2">
              <Button type="button" size="sm" className="flex-1" onClick={() => { setInfoOpen(false); setInviteOpen(true) }}>
                <UserPlus size={14} className="mr-1" /> {u('peerInvite')}
              </Button>
              <Button type="button" size="sm" variant="outline" className="flex-1" onClick={() => navigator.clipboard?.writeText(inviteLink)}>
                <Link2 size={14} className="mr-1" /> {u('peerCopyLink')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Create community modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowCreate(false)}>
          <div
            className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-neutral-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{u('peerNewCommunity')}</h3>
              <button type="button" onClick={() => setShowCreate(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={createGroup} className="flex gap-2">
              <Input value={newGroup} onChange={(e) => setNewGroup(e.target.value)} placeholder={u('groupNamePlaceholder')} autoFocus />
              <Button type="submit" disabled={creating} size="sm" className="shrink-0">
                <Plus size={14} className="mr-1" /> {u('groupCreateBtn')}
              </Button>
            </form>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              <ShieldCheck size={13} className="shrink-0 text-green-600 dark:text-green-400" />
              {u('groupPrivacy')}
            </p>
          </div>
        </div>
      )}

      {/* Invite members modal */}
      {inviteOpen && selectedGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setInviteOpen(false)}>
          <div
            className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-neutral-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <UserPlus size={16} /> {u('peerInvite')}
              </h3>
              <button type="button" onClick={() => setInviteOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">{u('peerInviteEmailHint')}</p>
            <textarea
              value={inviteEmails}
              onChange={(e) => { setInviteEmails(e.target.value); setInviteMsg('') }}
              placeholder="friend@email.com, coworker@email.com"
              rows={2}
              className="mt-3 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm outline-none focus:border-neutral-400 dark:border-white/10 dark:bg-white/5 dark:text-neutral-100"
            />
            <Button type="button" size="sm" className="mt-2 w-full" disabled={inviteSending} onClick={sendInvites}>
              <Send size={14} className="mr-1" /> {inviteSending ? 'Sending…' : u('peerInviteSend')}
            </Button>
            {inviteMsg && (
              <p className="mt-2 rounded-lg bg-neutral-100 px-3 py-2 text-xs text-neutral-600 dark:bg-white/5 dark:text-neutral-300">{inviteMsg}</p>
            )}
            <div className="my-3 h-px bg-neutral-200 dark:bg-white/10" />
            <p className="text-xs text-neutral-500 dark:text-neutral-400">{u('peerInviteLink')}</p>
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-2 dark:border-white/10 dark:bg-white/5">
              <Link2 size={15} className="shrink-0 text-neutral-400" />
              <input
                readOnly
                value={inviteLink}
                className="flex-1 bg-transparent text-xs text-neutral-600 outline-none dark:text-neutral-300"
              />
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(inviteLink)}
                className="shrink-0 rounded-lg bg-neutral-950 px-3 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-neutral-950"
              >
                {u('peerCopyLink')}
              </button>
            </div>
          </div>
        </div>
      )}
      <CameraCapture open={showCamera} onCapture={onCameraCapture} onClose={() => setShowCamera(false)} />
    </Card>
  )
}