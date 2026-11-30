'use client'

import { useEffect, useState } from 'react'

const KEY = 'setu-avatar'

export function useAvatar() {
  const [avatar, setAvatarState] = useState(null)

  useEffect(() => {
    try {
      const v = localStorage.getItem(KEY)
      if (v) setAvatarState(v)
    } catch { }
  }, [])

  const setAvatar = (dataUrl) => {
    try {
      if (dataUrl) localStorage.setItem(KEY, dataUrl)
      else localStorage.removeItem(KEY)
    } catch { }
    setAvatarState(dataUrl || null)
  }

  return [avatar, setAvatar]
}
