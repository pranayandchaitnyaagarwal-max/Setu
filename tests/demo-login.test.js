import { describe, it, expect } from 'vitest'
import { isAdminKey, adminPassword } from '@/lib/adminAccess'

describe('adminAccess', () => {
  it('accepts the default ADMIN password', () => {
    expect(isAdminKey('ADMIN')).toBe(true)
    expect(adminPassword()).toBe('ADMIN')
  })

  it('rejects anything else', () => {
    expect(isAdminKey('')).toBe(false)
    expect(isAdminKey('SETU-ADMIN-2026')).toBe(false)
    expect(isAdminKey('password')).toBe(false)
    expect(isAdminKey(null)).toBe(false)
    expect(isAdminKey(undefined)).toBe(false)
  })
})

describe('public demo', () => {
  it('no longer exposes a guest provider on the live site', async () => {
    const { authOptions } = await import('@/lib/auth-options')
    const guest = authOptions.providers.find((p) => p.options?.id === 'guest')
    expect(guest).toBeUndefined()
  })
})