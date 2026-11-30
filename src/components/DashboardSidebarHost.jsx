'use client'

import { useEffect, useState } from 'react'
import DashboardSidebar from '@/components/DashboardSidebar'

export default function DashboardSidebarHost() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const handler = () => setOpen(true)
    window.addEventListener('open-dashboard-menu', handler)
    return () => window.removeEventListener('open-dashboard-menu', handler)
  }, [])

  return <DashboardSidebar open={open} onClose={() => setOpen(false)} />
}
