'use client'

import { useState, useEffect, useRef } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Loader2, Mail, UserPlus, LogIn, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useUi } from '@/lib/ui'
import { useRt } from '@/lib/rt'

function GoogleIcon({ size = 18, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  )
}

function EmailVerdict({ state }) {
  if (!state || state === 'idle' || state === 'checking') return null
  if (state === 'checking') {
    return <p className="text-xs text-neutral-400">Checking email domain…</p>
  }
  if (state.valid) {
    return (
      <p className="rounded-lg bg-green-500/10 px-3 py-2 text-xs font-medium text-green-700 dark:text-green-300">
        {state.isGov ? 'Verified official government email ✓' : 'Valid email ✓'}
      </p>
    )
  }
  return (
    <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">
      {state.reason || 'This email address could not be validated.'}
    </p>
  )
}

export default function LoginForm({ googleEnabled = false, initialMode = 'signin' }) {
  const [loading, setLoading] = useState(false)
  const { u } = useUi()
  const tr = useRt()
  const router = useRouter()
  const [mode, setMode] = useState(
    initialMode === 'signup'
      ? 'signup'
      : typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'signup'
        ? 'signup'
        : 'signin'
  )
  const [form, setForm] = useState({ email: '', name: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [emailState, setEmailState] = useState('idle')
  const checkSeq = useRef(0)
  // Two-step manual sign-in state. otpStep is null on the credentials step and
  // set once the code has been sent; it also carries a demo code when no email
  // provider is configured so the flow stays testable.
  const [otpStep, setOtpStep] = useState(null)
  const [otp, setOtp] = useState('')
  const [otpLoading, setOtpLoading] = useState(false)

  useEffect(() => {
    if (initialMode === 'signup') setMode('signup')
  }, [initialMode])

  const verifyEmail = async (value) => {
    const email = String(value || '').trim()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setEmailState('idle')
      return
    }
    const seq = ++checkSeq.current
    setEmailState('checking')
    try {
      const res = await fetch('/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (seq === checkSeq.current) setEmailState(data)
    } catch {
      if (seq === checkSeq.current) setEmailState({ valid: true, reason: 'Could not verify — you can continue.' })
    }
  }

  const handleGoogleSignIn = async () => {
    setLoading(true)
    const res = await signIn('google', { callbackUrl: '/dashboard', redirect: false })
    if (res?.error) {
      setError(res.error)
      setLoading(false)
    } else if (res?.ok || res?.status === 200) {
      router.push('/dashboard')
      router.refresh()
    }
  }

  // Step 1 of manual sign-in: validate details, then send the OTP.
  const sendCode = async () => {
    setError('')
    const email = form.email.trim().toLowerCase()
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError(u('loginEmailInvalid'))
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json?.() || {}
      if (!res.ok) {
        setError(data.error || u('loginFailed'))
        setLoading(false)
        return
      }
      setOtpStep({ email, demoCode: data.demoCode || null })
      setOtp('')
      setLoading(false)
    } catch {
      setError(u('loginFailed'))
      setLoading(false)
    }
  }

  // Step 2 of manual sign-in: verify the code, then finish with signIn().
  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    const code = otp.trim()
    if (!/^\d{6}$/.test(code)) {
      setError(u('loginOtpRequired'))
      return
    }
    setOtpLoading(true)
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpStep.email, otp: code }),
      })
      const data = await res.json?.() || {}
      if (!res.ok || !data.token) {
        setError(data.error || u('loginFailed'))
        setOtpLoading(false)
        return
      }
      const finalRes = await signIn('email', {
        email: otpStep.email,
        name: form.name.trim() || otpStep.email.split('@')[0],
        password: form.password,
        otpToken: data.token,
        callbackUrl: '/dashboard',
        redirect: false,
      })
      if (finalRes?.error) {
        setError(u('loginFailed'))
        setOtpLoading(false)
        return
      }
      if (finalRes?.ok || finalRes?.status === 200) {
        router.push('/dashboard')
        router.refresh()
        return
      }
      setError(u('loginFailed'))
      setOtpLoading(false)
    } catch {
      setError(u('loginFailed'))
      setOtpLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const email = form.email.trim()
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError(u('loginEmailInvalid'))
      return
    }
    if (!form.password) {
      setError(u('loginPasswordRequired'))
      return
    }
    if (mode === 'signup') {
      if (!form.name.trim() || form.name.trim().length < 2) {
        setError('Please enter your full name.')
        return
      }
      if (form.password.length < 6) {
        setError('Password must be at least 6 characters.')
        return
      }
      if (form.password !== form.confirm) {
        setError('Passwords do not match.')
        return
      }
      if (emailState && emailState !== 'checking' && emailState !== 'idle' && emailState.valid === false) {
        setError(emailState.reason || 'Please check your email address.')
        return
      }
    }
    await sendCode()
  }

  const switchMode = (m) => {
    setMode(m)
    setError('')
    setEmailState('idle')
    setOtpStep(null)
    setOtp('')
  }

return (
    <div className="space-y-4">
      {googleEnabled && (
        <Button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          variant="outline"
          size="lg"
          className="w-full gap-3 border-neutral-300"
        >
          {loading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <GoogleIcon />}
          {loading ? 'Redirecting…' : tr('Sign in with Google')}
        </Button>
      )}

      <div className="space-y-4 pt-1">
          <div className="grid grid-cols-2 gap-1 rounded-full border border-neutral-200 bg-white p-1 dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${
                mode === 'signin' ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950' : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400'
              }`}
            >
              <LogIn size={13} /> Sign in
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${
                mode === 'signup' ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950' : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400'
              }`}
            >
              <UserPlus size={13} /> Sign up
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <Label htmlFor="email">{u('loginEmail')}</Label>
              <Input
                id="email"
                type="email"
                placeholder="citizen@example.com"
                value={form.email}
                onChange={(e) => {
                  setForm({ ...form, email: e.target.value })
                  setEmailState('idle')
                }}
                onBlur={() => verifyEmail(form.email)}
              />
              <div className="mt-2"><EmailVerdict state={emailState} /></div>
            </div>
            <div>
              <Label htmlFor="name">{u('loginName')}</Label>
              <Input
                id="name"
                type="text"
                placeholder="Your Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="password">{u('loginPassword')}</Label>
              <Input
                id="password"
                type="password"
                placeholder={mode === 'signup' ? 'Create a password (min 6 characters)' : u('loginPasswordPlaceholder')}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            {mode === 'signup' && (
              <div>
                <Label htmlFor="confirm">Confirm password</Label>
                <Input
                  id="confirm"
                  type="password"
                  placeholder="Re-enter your password"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                />
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">{error}</p>
          )}

          {otpStep ? (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
                <p className="flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
                  <ShieldCheck size={15} aria-hidden="true" className="text-green-600" />
                  {u('loginOtpTitle')}
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {u('loginOtpSent').replace('{email}', otpStep.email).replace('{action}', u(mode === 'signup' ? 'loginActionSignup' : 'loginActionSignin'))}
                </p>
                {otpStep.demoCode && (
                  <p className="mt-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                    {u('loginOtpDemoHint')} <strong>{otpStep.demoCode}</strong>
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="otp">{u('loginOtpPlaceholder')}</Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  disabled={otpLoading}
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={otpLoading}>
                {otpLoading ? (
                  <>
                    <Loader2 size={16} className="mr-2 animate-spin" aria-hidden="true" />
                    {u('loginOtpVerifying')}
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} className="mr-2" aria-hidden="true" />
                    {mode === 'signup' ? u('loginOtpVerifySignup') : u('loginOtpVerify')}
                  </>
                )}
              </Button>
              <div className="flex items-center justify-between gap-2 text-xs">
                <button type="button" onClick={sendCode} disabled={loading || otpLoading} className="rounded-lg px-2 py-1.5 font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200">
                  {u('loginOtpResend')}
                </button>
                <button type="button" onClick={() => { setOtpStep(null); setOtp(''); setError('') }} disabled={otpLoading} className="rounded-lg px-2 py-1.5 font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200">
                  {u('loginOtpBack')}
                </button>
              </div>
            </form>
          ) : (
            <>
              <Button type="button" onClick={handleSubmit} size="lg" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 size={16} className="mr-2 animate-spin" aria-hidden="true" />
                    {u('loginOtpSending')}
                  </>
                ) : (
                  <>
                    {mode === 'signup' ? <UserPlus size={16} className="mr-2" aria-hidden="true" /> : <Mail size={16} className="mr-2" aria-hidden="true" />}
                    {mode === 'signup' ? 'Create account' : u('loginSignIn')}
                  </>
                )}
              </Button>
              <p className="text-center text-xs text-neutral-400">
                {mode === 'signup'
                  ? 'Create an account, then confirm the code sent to your email.'
                  : "Enter your details and confirm the code we email you for two-step security."}
              </p>
            </>
          )}
        </div>
    </div>
  )
}