import { describe, it, expect } from 'vitest'
import { isValidAadhaar, extractAadhaar } from '@/lib/aadhaarCheck'

describe('isValidAadhaar (Verhoeff checksum)', () => {
  it('rejects short / long / non-digit input', () => {
    expect(isValidAadhaar('1234')).toBe(false)
    expect(isValidAadhaar('123456789012')).toBe(false) // random -> fails checksum
    expect(isValidAadhaar('abcd')).toBe(false)
    expect(isValidAadhaar('')).toBe(false)
    expect(isValidAadhaar(null)).toBe(false)
  })

  it('accepts a structurally valid number', () => {
    // 398465123451 has a valid Verhoeff check digit; 111111111111 does not.
    expect(isValidAadhaar('398465123451')).toBe(true)
    expect(isValidAadhaar('111111111111')).toBe(false)
  })

  it('extracts a valid Aadhaar from embedded text', () => {
    const num = '398465123451'
    expect(extractAadhaar(`UID: ${num}`)).toBe(num)
    expect(extractAadhaar(`Aadhaar ${num.slice(0, 4)} ${num.slice(4, 8)} ${num.slice(8)}`)).toBe(num)
    expect(extractAadhaar('no numbers here')).toBeNull()
    expect(extractAadhaar('123456789012123456789012')).toBeNull() // random, fails checksum
  })
})