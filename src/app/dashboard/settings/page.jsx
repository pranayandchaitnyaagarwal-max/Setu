import DashboardView from '@/components/DashboardView'
import ErrorBoundary from '@/components/ErrorBoundary'

export const dynamic = 'force-dynamic'

export default function SettingsPage() {
  return (
    <main className="min-h-screen pt-28 pb-28">
      <ErrorBoundary>
        <DashboardView initialTab="settings" />
      </ErrorBoundary>
    </main>
  )
}
