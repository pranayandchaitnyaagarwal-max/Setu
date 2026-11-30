import { NextResponse } from 'next/server'
import { getSessionIdentity } from '@/lib/session'
import { enforceRateLimit } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

const XML_MAX_BYTES = 4_000_000 // real offline e-KYC files are only a few KB

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'aadhaar-offline-verify', limit: 6, windowMs: 60_000 })
  if (limited) return limited
  const identity = await getSessionIdentity()
  if (!identity?.email) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in first.' }, { status: 401 })
  }

  let body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const xml = String(body.xml || '').trim()
  if (!xml) {
    return NextResponse.json({ error: 'Please upload your Offline e-KYC XML file.' }, { status: 400 })
  }
  // Real Aadhaar XML files are a few KB. Reject oversized payloads before the
  // XML/DSig parsers touch them (memory DoS guard).
  if (Buffer.byteLength(xml, 'utf8') > XML_MAX_BYTES) {
    return NextResponse.json({ error: 'That file is too large to be an Offline e-KYC XML.' }, { status: 413 })
  }

  const { verifyOfflineAadhaar } = await import('@/lib/offlineAadhaar')
  const result = verifyOfflineAadhaar(xml)

  if (!result.ok) {
    return NextResponse.json(
      { success: false, verified: false, error: result.error, signedByUidai: !!result.signedByUidai },
      { status: 422 }
    )
  }

  // Step: confirm the document actually belongs to this signed-in citizen.
  const { compareNames } = await import('@/lib/verifyName')
  const { score, match } = compareNames(result.name, identity.name)

  const payload = {
    success: true,
    verified: match,
    signedByUidai: true,
    ekycName: result.name,
    accountName: identity.name,
    score,
    maskedAadhaar: result.maskedAadhaar,
    dob: result.dob,
    gender: result.gender,
    address: result.address,
    referenceId: result.referenceId,
  }

  if (!match) {
    payload.message =
      'The document is a genuine UIDAI record, but the name does not match your signed-in account. Verification not completed.'
  } else {
    try {
      const { getPrisma } = await import('@/lib/prisma')
      const p = getPrisma()
      if (p) {
        await p.user.upsert({
          where: { email: identity.email },
          update: { isAadhaarVerified: true, aadhaarLastFour: result.maskedAadhaar.slice(-4) },
          create: {
            email: identity.email,
            name: identity.name || 'Citizen User',
            image: null,
            isAadhaarVerified: true,
            aadhaarLastFour: result.maskedAadhaar.slice(-4),
          },
        })
      }
    } catch { }
  }

  return NextResponse.json(payload)
}
