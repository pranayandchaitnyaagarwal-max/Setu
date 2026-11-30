'use client'

import { useRef } from 'react'
import { Camera, X } from 'lucide-react'

export default function AvatarUpload({ image, name, onChange, size = 56, rounded = 'rounded-2xl' }) {
  const ref = useRef(null)

  const onPick = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = () => onChange?.(reader.result)
    reader.readAsDataURL(f)
  }

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {image ? (
        <img src={image} alt={name || 'profile'} className={`h-full w-full ${rounded} object-cover`} referrerPolicy="no-referrer" />
      ) : (
        <div className={`flex h-full w-full items-center justify-center ${rounded} bg-neutral-200 text-lg font-semibold text-neutral-700 dark:bg-white/10 dark:text-neutral-100`}>
          {(name || '?').charAt(0)}
        </div>
      )}
      {image && (
        <button
          type="button"
          onClick={() => onChange?.(null)}
          className="absolute -top-1 -left-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition hover:scale-105"
          aria-label="Remove profile photo"
        >
          <X size={13} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-neutral-950 text-white shadow-md transition hover:scale-105 dark:bg-white dark:text-neutral-950"
        aria-label="Change profile photo"
      >
        <Camera size={14} aria-hidden="true" />
      </button>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={onPick} />
    </div>
  )
}
