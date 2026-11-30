'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, Loader2, RefreshCw, X } from 'lucide-react'

// Opens the device camera via getUserMedia (permission prompt), shows a live
// viewfinder and captures a JPEG data URL. Falls back nicely if the camera is
// unavailable so users can still use the Upload option.
export default function CameraCapture({ open, onCapture, onClose }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const [facing, setFacing] = useState('environment')
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')

  const stopStream = () => {
    const stream = streamRef.current
    if (stream) {
      stream.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
  }

  const startCamera = async (mode) => {
    setError('')
    setStarting(true)
    stopStream()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      })
      streamRef.current = stream
      setStarting(false)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
    } catch {
      setStarting(false)
      setError('Camera unavailable or permission denied. You can allow camera access, or use the Upload option instead.')
    }
  }

  useEffect(() => {
    if (!open) return
    startCamera('environment')
    return () => stopStream()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const flipCamera = () => {
    const next = facing === 'environment' ? 'user' : 'environment'
    setFacing(next)
    startCamera(next)
  }

  const capture = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !streamRef.current) return
    const w = video.videoWidth || 1280
    const h = video.videoHeight || 720
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d').drawImage(video, 0, 0, w, h)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    stopStream()
    onCapture?.(dataUrl)
    onClose?.()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-neutral-950/95 backdrop-blur-sm">
      <div className="flex items-center justify-between px-5 py-4 text-white">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Camera size={18} aria-hidden="true" /> Take a photo
        </div>
        <button
          type="button"
          onClick={() => { stopStream(); onClose?.() }}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
          aria-label="Close camera"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="relative mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 pb-4">
        <div className="relative aspect-[4/3] w-full max-h-full overflow-hidden rounded-2xl bg-black shadow-2xl">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
            aria-label="Camera preview"
          />
          {starting && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-neutral-950/60 text-white">
              <Loader2 className="animate-spin" size={28} aria-hidden="true" />
              <span className="text-sm text-neutral-300">Starting camera…</span>
            </div>
          )}
        </div>
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="mx-auto w-full max-w-xl px-4 pb-8">
        {error && (
          <div className="mb-4 rounded-xl border border-white/10 bg-neutral-900 px-4 py-3 text-center text-sm text-neutral-300">
            {error}
          </div>
        )}
        <div className="flex items-center justify-center gap-8">
          <button
            type="button"
            onClick={flipCamera}
            disabled={starting}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-40"
            title="Flip camera"
            aria-label="Flip camera"
          >
            <RefreshCw size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={capture}
            disabled={starting || !!error}
            className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-neutral-950 shadow-lg ring-4 ring-white/30 transition hover:scale-105 disabled:opacity-40"
            aria-label="Capture photo"
          >
            <span className="h-12 w-12 rounded-full border-4 border-neutral-950" />
          </button>
          <span className="w-11" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}