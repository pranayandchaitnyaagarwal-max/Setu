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

const ERROR_COPY = {
  'not-allowed': 'Microphone blocked — allow access in your browser.',
  'service-not-allowed': 'Microphone blocked — allow access in your browser.',
  'audio-capture': 'No microphone found.',
  'no-speech': "Didn't catch that — try again.",
  network: 'Speech service unreachable — check your connection.',
  'language-not-supported': 'This language is not available for voice here.',
  aborted: '',
}

// Chrome/Edge/Safari expose the Web Speech API. Firefox does not, so those
// users fall through to recording audio and transcribing it on the server.
function getNativeEngine() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export default function VoiceInput({
  speechLang = 'en-IN',
  onResult,
  className = '',
  numeric = false,
  translate = false,
}) {
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  const recRef = useRef(null)
  const streamRef = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const statusTimerRef = useRef(null)
  const mountedRef = useRef(true)
  const deliveredRef = useRef(false)
  const cancelledRef = useRef(false)
  const fellBackRef = useRef(false)

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const flash = (message, ms = 3500) => {
    if (!mountedRef.current) return
    setStatus(message)
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current)
    statusTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setStatus('')
    }, ms)
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      clearTimer()
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current)
      try { recRef.current?.abort?.() } catch {}
      const rec = recorderRef.current
      if (rec && rec.state !== 'inactive') {
        try { rec.stop() } catch {}
      }
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }

  // Stops whichever engine is active. The recorder path leaves the stream open
  // until `onstop` has flushed the final chunk.
  const stopEverything = (cancelled = false) => {
    cancelledRef.current = cancelled
    clearTimer()
    try { recRef.current?.abort?.() } catch {}
    recRef.current = null
    const rec = recorderRef.current
    recorderRef.current = null
    if (rec && rec.state !== 'inactive') {
      try { rec.stop() } catch { stopStream() }
    } else {
      stopStream()
    }
    if (mountedRef.current) {
      setListening(false)
      setStatus('')
    }
  }

  // Deliver the transcript. If `translate` is true, translate to English first
  // (for name/ID/issue fields where downstream systems expect English).
  const deliver = async (text) => {
    if (deliveredRef.current) return
    deliveredRef.current = true
    const cleaned = normalize(text, numeric)
    if (!cleaned) {
      if (mountedRef.current) {
        setListening(false)
        setBusy(false)
        flash(ERROR_COPY['no-speech'])
      }
      return
    }
    let finalText = cleaned
    if (translate && !numeric && needsTranslation(cleaned)) {
      if (mountedRef.current) setStatus('Translating…')
      finalText = await translateToEnglish(cleaned)
    }
    if (mountedRef.current) {
      onResult(finalText)
      setListening(false)
      setBusy(false)
      setStatus('')
    }
  }

  // Detects non-Latin scripts (Devanagari, Bengali, Tamil, etc.) that the
  // backend / form handlers expect in English.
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

  // Preferred path: the browser engine. It is instant, free, auto-stops on a
  // pause. For Indian languages the native engine is hit-or-miss: Chrome
  // supports ~8 BCP-47 tags, Edge/Safari fewer, Firefox none. We therefore
  // try native first but fall back to the server (Groq Whisper, which supports
  // 100+ languages) if the engine errors, reports no-speech, or simply
  // produces nothing useful after a short grace period.
  const startNative = () => {
    const SR = getNativeEngine()
    if (!SR) {
      startServer()
      return
    }
    try { recRef.current?.abort?.() } catch {}
    deliveredRef.current = false
    cancelledRef.current = false
    fellBackRef.current = false

    const rec = new SR()
    rec.lang = speechLang
    rec.interimResults = true
    rec.continuous = false
    rec.maxAlternatives = 1
    let finalText = ''
    let errored = false
    let gotAnyResult = false

    rec.onstart = () => {
      if (mountedRef.current) {
        setListening(true)
        setBusy(false)
        setStatus('Listening…')
      }
      // If native engine doesn't produce ANY result within ~4s, fall back.
      // This catches languages the engine claims to support but actually
      // returns silence for (common for hi-IN, ta-IN, etc. on many devices).
      timerRef.current = setTimeout(() => {
        if (!gotAnyResult && !deliveredRef.current && !errored && !cancelledRef.current && !fellBackRef.current) {
          fellBackRef.current = true
          try { rec.abort?.() } catch {}
          if (mountedRef.current) setStatus('Switching to server…')
          startServer()
        }
      }, 4000)
    }

    rec.onresult = (e) => {
      gotAnyResult = true
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]
        if (result.isFinal) finalText += result[0].transcript
        else interim += result[0].transcript
      }
      if (mountedRef.current) {
        const heard = (finalText + interim).trim()
        setStatus(heard ? `Listening… ${heard}` : 'Listening…')
      }
      if (finalText.trim()) {
        const text = finalText
        finalText = ''
        try { rec.stop() } catch {}
        deliver(text)
      }
    }

    rec.onerror = (ev) => {
      const code = ev?.error || 'unknown'
      errored = true
      if (code === 'aborted') return
      // Broad fallback: network, unsupported language, no-speech, audio-capture,
      // not-allowed (if permissions change mid-session), service-not-allowed.
      if (!fellBackRef.current && (code === 'network' || code === 'language-not-supported' || code === 'no-speech' || code === 'audio-capture' || code === 'service-not-allowed')) {
        fellBackRef.current = true
        try { rec.abort?.() } catch {}
        startServer()
        return
      }
      if (mountedRef.current) {
        setListening(false)
        setBusy(false)
        flash(ERROR_COPY[code] || 'Voice unavailable right now.')
      }
    }

    rec.onend = () => {
      if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
      if (mountedRef.current) setListening(false)
      // Ended without a result and without an error: the citizen paused too
      // long, said nothing, or the engine silently gave up. Rather than just
      // reporting failure, hand off to the recorder so the attempt still has a
      // chance of producing text.
      if (!deliveredRef.current && !errored && !cancelledRef.current && !fellBackRef.current && mountedRef.current) {
        fellBackRef.current = true
        startServer()
      }
    }

    recRef.current = rec
    try {
      rec.start()
    } catch {
      startServer()
    }
  }

  // Record, downsample to 16 kHz mono WAV and let the server transcribe.
  //
  // This is the primary path for every non-English language. Chrome's Web
  // Speech engine advertises hi-IN/ta-IN/... but on most devices it either
  // returns nothing or returns English transliteration, and because it reports
  // *some* result the fallback timer never fires. Recording and sending to
  // Whisper is deterministic and handles all 100+ languages the same way.
  const startServer = () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      flash('Voice is not supported in this browser.')
      return
    }
    deliveredRef.current = false
    cancelledRef.current = false
    setBusy(true)
    setStatus('Requesting microphone…')
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        let rec
        try {
          rec = new MediaRecorder(stream)
        } catch {
          stopStream()
          setBusy(false)
          flash('Voice unavailable right now.')
          return
        }

        // Silence detection so the recording stops on its own a moment after
        // the citizen finishes speaking, instead of waiting for a second tap.
        let audioCtx = null
        let analyser = null
        let timeData = null
        try {
          const AC = window.AudioContext || window.webkitAudioContext
          audioCtx = new AC()
          // Some browsers start the context suspended even from a click.
          // Without this the analyser reads pure silence and we would stop
          // recording before the citizen has finished their first sentence.
          try { audioCtx.resume?.() } catch {}
          const source = audioCtx.createMediaStreamSource(stream)
          analyser = audioCtx.createAnalyser()
          analyser.fftSize = 1024
          source.connect(analyser)
          timeData = new Uint8Array(analyser.fftSize)
        } catch {
          analyser = null
        }

        const closeAudio = () => {
          try { audioCtx?.close?.() } catch {}
          audioCtx = null
        }

        chunksRef.current = []
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size) chunksRef.current.push(e.data)
        }
        rec.onstop = async () => {
          clearTimer()
          closeAudio()
          if (!mountedRef.current) {
            stopStream()
            return
          }
          setListening(false)
          setBusy(true)
          setStatus('Transcribing…')
          try {
            const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
            if (!blob.size) throw new Error('No audio captured.')
            const buf = await blob.arrayBuffer()
            const AC = window.AudioContext || window.webkitAudioContext
            const ctx = new AC()
            const audio = await ctx.decodeAudioData(buf.slice(0))
            ctx.close?.()
            const target = 16000
            const offline = new OfflineAudioContext(
              1,
              Math.max(1, Math.ceil(audio.duration * target)),
              target
            )
            const source = offline.createBufferSource()
            source.buffer = audio
            source.connect(offline.destination)
            source.start()
            const rendered = await offline.startRendering()
            const wav = encodeWAV(rendered.getChannelData(0), target)
            const resp = await fetch('/api/transcribe', {
              method: 'POST',
              headers: { 'x-speech-lang': speechLang },
              body: wav,
            })
            const data = await resp.json().catch(() => ({}))
            if (!resp.ok) throw new Error(data.error || 'Transcription failed')
            deliver(data.text || '')
          } catch (err) {
            console.error('[voice] transcription failed', err)
            if (mountedRef.current) {
              setBusy(false)
              flash('Could not transcribe — try again.')
            }
          } finally {
            stopStream()
          }
        }
        recorderRef.current = rec
        rec.start()
        setBusy(false)
        setListening(true)
        setStatus('Listening…')

        // Auto-stop: ~1.4 s of silence after speech, or 8 s of silence if the
        // citizen never starts, or a hard 30 s cap. Threshold is RMS amplitude.
        let speechStarted = false
        let silentFor = 0
        const startedAt = Date.now()
        const tick = () => {
          if (!mountedRef.current || cancelledRef.current || rec.state === 'inactive') return
          const elapsed = Date.now() - startedAt
          if (analyser && timeData) {
            analyser.getByteTimeDomainData(timeData)
            let sum = 0
            for (let i = 0; i < timeData.length; i++) {
              const v = (timeData[i] - 128) / 128
              sum += v * v
            }
            const rms = Math.sqrt(sum / timeData.length)
            if (rms > 0.02) {
              speechStarted = true
              silentFor = 0
            } else if (speechStarted) {
              silentFor += 120
            }
          }
          const finished =
            (speechStarted && silentFor > 1400) ||
            (!speechStarted && elapsed > 8000) ||
            elapsed > 30000
          if (finished) {
            try { if (rec.state !== 'inactive') rec.stop() } catch {}
            return
          }
          timerRef.current = setTimeout(tick, 120)
        }
        timerRef.current = setTimeout(tick, 300)
      })
      .catch((err) => {
        console.error('[voice] microphone unavailable', err)
        setBusy(false)
        setListening(false)
        const code =
          err?.name === 'NotAllowedError'
            ? 'not-allowed'
            : err?.name === 'NotFoundError'
              ? 'audio-capture'
              : ''
        flash(ERROR_COPY[code] || 'Microphone unavailable.')
      })
  }

  const start = () => {
    if (busy) return
    if (listening) {
      stopEverything(true)
      return
    }
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current)
    setStatus('')
    // English is the one language the browser engine genuinely gets right and
    // it is instant, so keep it as the fast path. Everything else records and
    // goes to Whisper, which is the only reliable option across Indian
    // languages on real devices.
    const isEnglish = /^en\b/i.test(speechLang || '')
    if (isEnglish && getNativeEngine()) startNative()
    else startServer()
  }

  const icon =
    busy && !listening ? (
      <Loader2 size={15} className="animate-spin" />
    ) : listening ? (
      <Square size={15} className="animate-pulse" />
    ) : (
      <Mic size={15} />
    )
  const label = status || 'Speak'

  return (
    <div className="relative inline-flex">
      {/* Visible feedback: the button alone gives no clue whether it is
          listening, transcribing or blocked, especially on a phone. */}
      <span
        role="status"
        aria-live="polite"
        className={`pointer-events-none absolute bottom-full right-0 z-20 mb-2 max-w-[70vw] truncate rounded-lg bg-neutral-950 px-2.5 py-1 text-[11px] font-medium text-white shadow-lg transition-opacity duration-150 dark:bg-white dark:text-neutral-950 ${status ? 'opacity-100' : 'opacity-0'}`}
      >
        {status || '\u00A0'}
      </span>
      <button
        type="button"
        onClick={start}
        disabled={busy && !listening}
        aria-label={label}
        aria-pressed={listening}
        title={label}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition-colors after:absolute after:-inset-1 after:content-[''] hover:bg-neutral-100 disabled:opacity-60 dark:border-white/15 dark:text-neutral-300 dark:hover:bg-white/10 lg:h-9 lg:w-9 ${listening ? 'bg-red-50 text-red-500 dark:bg-red-500/10' : ''} ${className}`}
      >
        {icon}
      </button>
    </div>
  )
}
