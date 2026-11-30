'use client'

import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Loader2 } from 'lucide-react'

const NUMBER_WORDS = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9', oh: '0', o: '0',
}

function normalize(text, numeric) {
  if (!text) return ''
  if (!numeric) return text.trim()
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((w) => NUMBER_WORDS[w] ?? w)
    .join('')
    .replace(/\D/g, '')
}

function encodeWAV(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const writeString = (off, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i))
  }
  writeString(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  let off = 44
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    off += 2
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

export default function VoiceInput({ speechLang = 'en-IN', onResult, className = '', numeric = false }) {
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const recRef = useRef(null)
  const streamRef = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])

  const cleanup = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try { recorderRef.current.stop() } catch {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }

  useEffect(() => () => {
    try { recRef.current?.stop() } catch {}
    cleanup()
  }, [])

  const src = speechLang ? speechLang.split('-')[0].toLowerCase() : 'en'

  // True when the text uses a script other than basic Latin (Devanagari, etc.).
  const needsTranslation = (text) => /[^\u0000-\u024F]/.test(text)

  const translateToEnglish = async (text) => {
    if (!text || !text.trim()) return text
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      const data = await res.json()
      return (data && data.text) || text
    } catch {
      return text
    }
  }

  const deliver = async (text) => {
    const cleaned = normalize(text, numeric)
    if (!cleaned) {
      setListening(false)
      setBusy(false)
      setStatus('')
      return
    }
    // Talk in any language → the box receives English. Native transcripts that
    // came through in a non-English script are translated server-side; the
    // server Whisper path already returns English.
    if (!numeric && needsTranslation(cleaned)) {
      setStatus('Translating…')
      const translated = await translateToEnglish(cleaned)
      onResult(translated)
    } else {
      onResult(cleaned)
    }
    setListening(false)
    setBusy(false)
    setStatus('')
  }

  const tryNative = () => {
    const SR =
      typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
    if (!SR) {
      setStatus('Voice is not supported in this browser.')
      return
    }
    try { recRef.current?.stop() } catch {}
    const rec = new SR()
    rec.lang = speechLang
    rec.interimResults = false
    rec.maxAlternatives = 1
    rec.onresult = (e) => deliver(e.results?.[0]?.[0]?.transcript || '')
    rec.onerror = () => {
      setStatus('Voice unavailable right now.')
      setListening(false)
    }
    rec.onend = () => setListening(false)
    recRef.current = rec
    try {
      rec.start()
      setListening(true)
      setStatus('Listening…')
    } catch {
      setStatus('Voice unavailable right now.')
    }
  }

  const transcribeViaServer = () => {
    return new Promise((resolve) => {
      setBusy(true)
      setStatus('Requesting microphone…')
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          streamRef.current = stream
          let rec
          try {
            rec = new MediaRecorder(stream)
          } catch {
            stream.getTracks().forEach((t) => t.stop())
            streamRef.current = null
            setBusy(false)
            setListening(false)
            setStatus('')
            resolve(false)
            return
          }
          chunksRef.current = []
          rec.ondataavailable = (e) => {
            if (e.data && e.data.size) chunksRef.current.push(e.data)
          }
          rec.onstop = async () => {
            setStatus('Transcribing…')
            try {
              const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
              const buf = await blob.arrayBuffer()
              const AC = window.AudioContext || window.webkitAudioContext
              const ctx = new AC()
              const audio = await ctx.decodeAudioData(buf.slice(0))
              const target = 16000
              const offline = new OfflineAudioContext(1, Math.ceil(audio.duration * target), target)
              const source = offline.createBufferSource()
              source.buffer = audio
              source.connect(offline.destination)
              source.start()
              const rendered = await offline.startRendering()
              const wav = encodeWAV(rendered.getChannelData(0), target)
              const resp = await fetch('/api/transcribe', { method: 'POST', body: wav })
              const data = await resp.json()
              if (!resp.ok) throw new Error(data.error || 'Transcription failed')
              await deliver(data.text || '')
            } catch (err) {
              console.error(err)
              // Server transcription failed → fall back to the browser engine.
              setListening(false)
              setBusy(false)
              setStatus('')
              tryNative()
            } finally {
              if (streamRef.current) {
                streamRef.current.getTracks().forEach((t) => t.stop())
                streamRef.current = null
              }
            }
          }
          recorderRef.current = rec
          rec.start()
          setListening(true)
          setStatus('Listening — tap to stop')
          resolve(true)
        })
        .catch((err) => {
          // Microphone denied → try the browser engine (may still have device).
          console.error(err)
          setBusy(false)
          setListening(false)
          setStatus('')
          resolve(false)
        })
    })
  }

  const start = async () => {
    if (busy) return
    if (listening) {
      try { recRef.current?.stop() } catch {}
      cleanup()
      return
    }
    // Prefer the server path (accurate + translates any language to English),
    // and fall back to the browser engine when it cannot run.
    const started = await transcribeViaServer()
    if (!started) tryNative()
  }

  const icon = busy && !listening
    ? <Loader2 size={15} className="animate-spin" />
    : listening
      ? <Square size={15} className="animate-pulse" />
      : <Mic size={15} />
  const label = status || 'Speak'

  return (
    <button
      type="button"
      onClick={start}
      disabled={busy && !listening}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition-colors hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-300 dark:hover:bg-white/10 ${listening ? 'bg-red-50 text-red-500 dark:bg-red-500/10' : ''} ${className}`}
    >
      {icon}
    </button>
  )
}
