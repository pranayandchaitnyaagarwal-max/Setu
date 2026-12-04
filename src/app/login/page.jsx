import { redirect } from 'next/navigation'
import { SITE_URL } from '@/lib/siteUrl'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import LoginForm from '@/components/LoginForm'
import T from '@/components/T'
import RtText from '@/components/RtText'

export const metadata = {
  title: 'Sign In',
  description:
    'Sign in to your Sabka Adhikar account to report welfare grievances, verify documents and access government schemes and community support.',
  alternates: { canonical: `${SITE_URL}/login` },
  robots: { index: false, follow: true },
}

export default async function LoginPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_CLIENT_ID !== 'replace-me.apps.googleusercontent.com'
  )
  return (
    <main className="flex min-h-screen items-center justify-center pt-16 pb-16">
      <div className="section-shell w-full max-w-md">
        <div className="mb-8 text-center">
          <div aria-hidden="true" className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-950 text-white shadow-[0_12px_30px_rgba(0,0,0,0.25)]">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <h1 className="text-balance text-3xl font-bold tracking-tightest sm:text-4xl"><T k="loginTitle" /></h1>
           <p className="mt-3 text-balance text-base text-neutral-500 dark:text-neutral-400"><T k="loginSubtitle" /></p>
        </div>
        <Card className="border-neutral-100 shadow-card dark:border-white/10">
          <CardHeader className="pb-2">
            <CardTitle><RtText text="Continue with Google" /></CardTitle>
            <CardDescription className="mt-1.5"><RtText text="Your welfare records stay private on a verified infrastructure." /></CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <LoginForm googleEnabled={googleEnabled} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}