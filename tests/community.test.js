import { describe, it, expect } from 'vitest'
import { isUserId, isAdminOf, createGroup } from '@/lib/community'

describe('isUserId (opaque id vs display name)', () => {
  it('recognizes cuid and mock ids', () => {
    expect(isUserId('clxv2abcd1234567890efghi')).toBe(true)
    expect(isUserId('mock-user-rajesh@welfare.gov.in')).toBe(true)
  })
  it('rejects display names', () => {
    expect(isUserId('Sunita Verma')).toBe(false)
    expect(isUserId('Rajesh')).toBe(false)
    expect(isUserId('demo@sabkaadhikar.com')).toBe(false)
  })
})

describe('isAdminOf (id-authoritative ACL)', () => {
  const admins = ['clxabc1234567890efghi', 'legacy-name-admin']

  it('grants admin by stable id', () => {
    expect(isAdminOf({ id: 'clxabc1234567890efghi', name: 'Spoofed' }, admins)).toBe(true)
  })

  it('refuses a display-name-only actor when ids are present', () => {
    // New-style groups store ids: matching by name must NOT grant admin.
    expect(isAdminOf({ id: 'other-id', name: 'legacy-name-admin' }, admins)).toBe(false)
    expect(isAdminOf({ id: 'other-id', name: 'Sunita Verma' }, admins)).toBe(false)
  })

  it('tolerates name fallback only for fully legacy (name-only) groups', () => {
    const legacy = ['Sunita Verma', 'Aarav Nair']
    expect(isAdminOf({ id: 'other-id', name: 'Sunita Verma' }, legacy)).toBe(true)
    expect(isAdminOf({ id: 'other-id', name: 'Not Admin' }, legacy)).toBe(false)
  })

  it('refuses missing actors', () => {
    expect(isAdminOf(null, admins)).toBe(false)
    expect(isAdminOf({ id: 'x' }, null)).toBe(false)
  })
})

describe('createGroup (memory fallback)', () => {
  it('creates a group with id-based membership', async () => {
    const g = await createGroup('Test Group', 'Sunita Verma', 'clxabc1234567890efghi')
    expect(g.name).toBe('Test Group')
    expect(g.createdById).toBe('clxabc1234567890efghi')
    expect(g.members).toContain('clxabc1234567890efghi')
  })
})