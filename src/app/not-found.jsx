import Link from 'next/link'

export const metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center dark:bg-neutral-950">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-400">404</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight">Sabka Adhikar — Page not found</h1>
      <p className="mt-3 max-w-md text-sm text-neutral-500 dark:text-neutral-400">
        The page you are looking for does not exist or has moved. Head back to the
        Sabka Adhikar home page to access welfare services, grievance redressal and
        community support.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-sm font-semibold text-white dark:bg-white dark:text-neutral-950"
      >
        Go to Sabka Adhikar
      </Link>
    </main>
  )
}
