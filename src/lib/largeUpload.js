'use client'

// Client-side chunked upload shared by the report form and suggestions.
// Files above SMALL_FILE_MAX stream to the server in ~2 MB base64 chunks
// (the classic single-request body limit) and are staged server-side; the
// staging id is then submitted with the record and consumed once.
export const SMALL_FILE_MAX = 3 * 1024 * 1024
export const MAX_FILE_BYTES = 1073741824 // 1 GB

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => {
      const result = String(reader.result || '')
      resolve(result.slice(result.indexOf(',') + 1))
    }
    reader.readAsDataURL(blob)
  })
}

export async function uploadLargeFile(file) {
  const start = await fetch('/api/upload/start', { method: 'POST' })
  const startData = await start.json().catch(() => null)
  if (!start.ok || !startData?.uploadId) {
    throw new Error(startData?.error || 'Could not start the upload.')
  }
  const uploadId = startData.uploadId
  const step = 2 * 1024 * 1024
  const total = Math.ceil(file.size / step)
  for (let i = 0; i < total; i++) {
    const slice = file.slice(i * step, Math.min((i + 1) * step, file.size))
    const data = await blobToBase64(slice)
    const res = await fetch('/api/upload/chunk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uploadId, idx: i, data }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => null)
      throw new Error(err?.error || 'Upload failed.')
    }
  }
  const fin = await fetch('/api/upload/finish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uploadId, mime: file.type || 'image/jpeg', name: file.name }),
  })
  const finData = await fin.json().catch(() => null)
  if (!fin.ok || !finData?.attachmentId) {
    throw new Error(finData?.error || 'Could not finalise the upload.')
  }
  return finData.attachmentId
}