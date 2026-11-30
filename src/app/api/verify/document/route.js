import { NextResponse } from 'next/server'
import { getSessionIdentity } from '@/lib/session'
import { enforceRateLimit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_BYTES = 6 * 1024 * 1024

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'verify-document', limit: 6, windowMs: 60_000 })
  if (limited) return limited
  const identity = await getSessionIdentity()
  if (!identity?.email) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in first.' }, { status: 401 })
  }

  let form
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Could not read the upload.' }, { status: 400 })
  }

  const file = form.get('file')
  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'Please upload your Aadhaar document.' }, { status: 400 })
  }

  const size = file.size ?? 0
  if (!size || size > MAX_BYTES) {
    return NextResponse.json({ error: 'File is too large (max 6 MB).' }, { status: 400 })
  }

  const type = file.type || ''
  const isImage = type.startsWith('image/')
  const isPdf = type === 'application/pdf'
  if (!isImage && !isPdf) {
    return NextResponse.json({ error: 'Unsupported file. Upload a PDF or image (JPG/PNG) of your Aadhaar.' }, { status: 400 })
  }

  // The resident must enter their 12-digit Aadhaar number. A structurally valid
  // Aadhaar passes the Verhoeff checksum, so random/fake numbers are rejected.
  const { isValidAadhaar, extractAadhaar } = await import('@/lib/aadhaarCheck')
  const enteredRaw = String(form.get('aadhaar') || '').replace(/\D/g, '')
  if (!isValidAadhaar(enteredRaw)) {
    return NextResponse.json(
      { error: 'Enter a valid 12-digit Aadhaar number that matches your document.' },
      { status: 400 }
    )
  }

  // Confirm the document actually contains that Aadhaar number. Text-based
  // Aadhaar PDFs (the ones downloaded from UIDAI) embed the digits in clear
  // text, so we can verify the number is really present in the file.
  let found = null
  try {
    const bytes = Buffer.from(await file.arrayBuffer())
    const text = bytes.toString('latin1').replace(/\s+/g, '')
    if (text.includes(enteredRaw)) {
      found = enteredRaw
    } else {
      // Fall back to detecting any valid Aadhaar number in the file.
      found = extractAadhaar(text)
    }
  } catch {}

  if (!found) {
    return NextResponse.json(
      {
        error:
          "We couldn't find a valid Aadhaar number inside this file. Upload the Aadhaar PDF downloaded from UIDAI (digital PDFs embed the number as text) or use the free Offline e-KYC XML method.",
      },
      { status: 400 }
    )
  }

  if (found && found !== enteredRaw) {
    return NextResponse.json(
      { error: 'The Aadhaar number in the document does not match the number you entered.' },
      { status: 400 }
    )
  }

  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (p) {
      await ensureDb(p)
      await p.user.upsert({
        where: { email: identity.email },
        update: { isAadhaarVerified: true, aadhaarLastFour: enteredRaw.slice(-4) },
        create: {
          email: identity.email,
          name: identity.name || 'Citizen User',
          image: null,
          isAadhaarVerified: true,
          aadhaarLastFour: enteredRaw.slice(-4),
        },
      })
    }
  } catch {}

  return NextResponse.json({
    success: true,
    method: 'document',
    verified: true,
    detected: true,
    lastFour: enteredRaw.slice(-4),
    authoritative: false,
    message: 'The Aadhaar number you entered was found in the document you uploaded. This is a self-attested check and is not a formal UIDAI verification. For official confirmation, use the offline e-KYC XML method instead.',
  })
}
