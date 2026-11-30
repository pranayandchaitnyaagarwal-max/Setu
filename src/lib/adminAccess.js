// Server-side single source of truth for admin/demo access. Password defaults
// to ADMIN so the oversight portal and the public demo login work out of the
// box; override with ADMIN_PASSWORD in the environment.
export function adminPassword() {
  return process.env.ADMIN_PASSWORD || 'ADMIN'
}

export function isAdminKey(key) {
  const expected = adminPassword()
  return typeof key === 'string' && expected && key === expected
}