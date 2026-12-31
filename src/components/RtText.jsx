'use client'

import { useRt } from '@/lib/rt'

export default function RtText({ text, className }) {
  const tr = useRt()
  return <span className={className} data-auto-translate-skip>{tr(text)}</span>
}
