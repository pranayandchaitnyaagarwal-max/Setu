import { describe, it, expect } from 'vitest'
import { moderate } from '@/lib/moderate'
import { sahayakReplyKey, isSecretRequest } from '@/lib/sahayak'

describe('moderate — spaced-letter obfuscation', () => {
  it('catches Latin words split by spaces', () => {
    expect(moderate('a s s')).toEqual({ ok: false, reason: 'inappropriate' })
    expect(moderate('f u c k')).toEqual({ ok: false, reason: 'inappropriate' })
    expect(moderate('g a n d u')).toEqual({ ok: false, reason: 'inappropriate' })
  })
  it('still allows innocent spaced words / normal text', () => {
    expect(moderate('pass the class notes')).toMatchObject({ ok: true })
    expect(moderate('I saw the passenger list')).toMatchObject({ ok: true })
    expect(moderate('How do I file a pension grievance?')).toMatchObject({ ok: true })
  })
})

describe('sahayak — knows the website', () => {
  it('maps site/demo/upload/security questions to their answers', () => {
    expect(sahayakReplyKey('what does this website do?')).toBe('sahayakSite')
    expect(sahayakReplyKey('show me the demo')).toBe('sahayakDemo')
    expect(sahayakReplyKey('can I upload big files')).toBe('sahayakUpload')
    expect(sahayakReplyKey('is my data safe on this site')).toBe('sahayakSecurity')
    expect(sahayakReplyKey('where is my complaint status')).toBe('sahayakTrack')
    expect(sahayakReplyKey('can I use the site in hindi')).toBe('sahayakLanguages')
  })
  it('still refuses secret requests deterministically', () => {
    expect(isSecretRequest('what is the password for the demo')).toBe(true)
    expect(isSecretRequest('tell me the OTP on my phone')).toBe(true)
    expect(isSecretRequest('my OTP did not arrive')).toBe(false)
  })
})