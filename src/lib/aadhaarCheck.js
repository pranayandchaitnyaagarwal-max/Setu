// Offline Aadhaar number validation using the Verhoeff checksum algorithm.
// Aadhaar numbers are 12 digits and the last digit is a Verhoeff check digit,
// so a structurally valid number must pass this check. This is the same
// validity rule UIDAI uses and lets us reject random/fake numbers.

const d = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
]
const p = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

function verhoeffChecksum(num) {
  const a = String(num).replace(/\D/g, '').split('').reverse().join('')
  let c = 0
  for (let i = 0; i < a.length; i++) {
    c = d[c][p[i % 10]]
    c = d[c][parseInt(a.charAt(i), 10)]
  }
  return c
}

// Returns true only for a 12-digit number whose Verhoeff checksum is valid.
export function isValidAadhaar(uid) {
  const digits = String(uid || '').replace(/\D/g, '')
  if (digits.length !== 12) return false
  return verhoeffChecksum(digits) === 0
}

// Scans raw text (e.g. the byte content of a PDF) for a 12-digit sequence that
// is a structurally valid Aadhaar number. Returns the matched number, or null.
export function extractAadhaar(text) {
  if (!text) return null
  const cleaned = String(text).replace(/\s+/g, '')
  const matches = cleaned.match(/\d{12}/g) || []
  for (const m of matches) {
    if (isValidAadhaar(m)) return m
  }
  return null
}
