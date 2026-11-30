import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req) {
  const token = process.env.HF_API_TOKEN
  if (!token) {
    return NextResponse.json(
      { error: 'Speech service not configured. Set HF_API_TOKEN.' },
      { status: 503 }
    )
  }

  let audio
  try {
    audio = await req.arrayBuffer()
  } catch {
    return NextResponse.json({ error: 'Could not read audio.' }, { status: 400 })
  }
  if (!audio || audio.byteLength === 0) {
    return NextResponse.json({ error: 'No audio received.' }, { status: 400 })
  }

  // whisper-small is a good accuracy/speed balance for short citizen phrases.
  const model = process.env.HF_MODEL || 'openai/whisper-small'

  try {
    // task=translate makes Whisper output English for any spoken language.
    const resp = await fetch(`https://api-inference.huggingface.co/models/${model}?task=translate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'audio/wav',
      },
      body: audio,
    })

    if (!resp.ok) {
      const detail = await resp.text()
      return NextResponse.json(
        { error: `Transcription failed (${resp.status}): ${detail.slice(0, 200)}` },
        { status: 502 }
      )
    }

    const data = await resp.json()
    const text = data?.text || ''
    return NextResponse.json({ text })
  } catch (err) {
    return NextResponse.json({ error: 'Transcription request failed.' }, { status: 500 })
  }
}
