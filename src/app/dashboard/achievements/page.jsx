import DashboardView from '@/components/DashboardView'
import ErrorBoundary from '@/components/ErrorBoundary'

export const dynamic = 'force-dynamic'

export default function AchievementsPage() {
  return (
    <main className="min-h-screen pt-28 pb-28">
      <ErrorBoundary>
        <DashboardView initialTab="achievements" />
      </ErrorBoundary>
    </main>
  )
}
